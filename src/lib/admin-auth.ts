import crypto from 'crypto';
import { cookies } from 'next/headers';
import { UserRole } from '@/types';
import { getUserById } from '@/lib/db';

export const ADMIN_COOKIE_NAME = 'diagnosticos_admin_token';

export interface AuthenticatedActor {
  id: string;
  email: string;
  name: string;
  teamName?: string;
  role: UserRole;
  isSuperAdmin: boolean;
}

function getSecret(): string {
  return (
    process.env.ADMIN_AUTH_SECRET ||
    process.env.ADMIN_PASSCODE ||
    process.env.FREEMODEL_API_KEY ||
    'diagnosticos-admin-hmac-secret-2026'
  );
}

export function getAdminPasscode(): string {
  return process.env.ADMIN_PASSCODE || 'admin2026';
}

export function usingDefaultPasscode(): boolean {
  return !process.env.ADMIN_PASSCODE;
}

function signValue(payload: string): string {
  return crypto.createHmac('sha256', getSecret()).update(payload).digest('hex');
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  if (!password || !storedHash || !storedHash.includes(':')) return false;
  const [salt, expectedHex] = storedHash.split(':');
  if (!salt || !expectedHex) return false;
  const derivedHex = crypto.scryptSync(password, salt, 64).toString('hex');
  return safeEqual(derivedHex, expectedHex);
}

function getAesKey(): Buffer {
  return crypto.createHash('sha256').update(getSecret()).digest();
}

export function encryptSecretJson(data: unknown): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getAesKey(), iv);
  const plain = JSON.stringify(data);
  const enc = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `enc1:${iv.toString('hex')}:${tag.toString('hex')}:${enc.toString('hex')}`;
}

export function decryptSecretJson<T = unknown>(blob: string): T | null {
  try {
    if (!blob) return null;
    if (!blob.startsWith('enc1:')) {
      return JSON.parse(blob) as T;
    }
    const parts = blob.split(':');
    if (parts.length !== 4) return null;
    const [, ivHex, tagHex, dataHex] = parts;
    const decipher = crypto.createDecipheriv('aes-256-gcm', getAesKey(), Buffer.from(ivHex, 'hex'));
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
    const plain = Buffer.concat([
      decipher.update(Buffer.from(dataHex, 'hex')),
      decipher.final(),
    ]).toString('utf8');
    return JSON.parse(plain) as T;
  } catch {
    return null;
  }
}

export function createSessionCookieToken(actor: {
  id: string;
  email: string;
  name: string;
  teamName?: string;
  role: UserRole;
}): string {
  const exp = Date.now() + 1000 * 60 * 60 * 24 * 7; // 7 days
  const payloadObj = {
    userId: actor.id,
    email: actor.email,
    name: actor.name,
    teamName: actor.teamName || '',
    role: actor.role,
    exp,
  };
  const encoded = Buffer.from(JSON.stringify(payloadObj), 'utf8').toString('base64url');
  const sig = signValue(`v2:${encoded}`);
  return `v2.${encoded}.${sig}`;
}

export function createAdminCookieToken(): string {
  return createSessionCookieToken({
    id: 'super-admin',
    email: 'superadmin@platform.local',
    name: 'Super Administrator',
    teamName: 'Platform Administration',
    role: 'SUPER_ADMIN',
  });
}

export function verifySessionCookieToken(token?: string | null): AuthenticatedActor | null {
  if (!token) return null;

  // Version 2 multi-user token
  if (token.startsWith('v2.')) {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [, encoded, sig] = parts;
    const expectedSig = signValue(`v2:${encoded}`);
    if (!safeEqual(sig, expectedSig)) return null;
    try {
      const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
      if (!parsed?.exp || Date.now() > Number(parsed.exp)) return null;
      const role: UserRole = parsed.role === 'SUPER_ADMIN' ? 'SUPER_ADMIN' : 'USER';
      return {
        id: String(parsed.userId),
        email: String(parsed.email || ''),
        name: String(parsed.name || 'User'),
        teamName: parsed.teamName ? String(parsed.teamName) : undefined,
        role,
        isSuperAdmin: role === 'SUPER_ADMIN',
      };
    } catch {
      return null;
    }
  }

  // Legacy admin passcode token compatibility
  if (token.includes('.')) {
    const [expStr, sig] = token.split('.');
    const expiresAt = Number(expStr);
    if (!expiresAt || Number.isNaN(expiresAt) || Date.now() > expiresAt) {
      return null;
    }
    const expectedSig = signValue(`admin:${expiresAt}`);
    if (!safeEqual(sig, expectedSig)) return null;
    return {
      id: 'super-admin',
      email: 'superadmin@platform.local',
      name: 'Super Administrator',
      teamName: 'Platform Administration',
      role: 'SUPER_ADMIN',
      isSuperAdmin: true,
    };
  }

  return null;
}

export function verifyAdminCookieToken(token?: string | null): boolean {
  return Boolean(verifySessionCookieToken(token));
}

export async function getAuthenticatedUser(): Promise<AuthenticatedActor | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
    const actor = verifySessionCookieToken(token);
    if (!actor) return null;

    if (actor.id !== 'super-admin') {
      const dbUser = await getUserById(actor.id);
      if (!dbUser || dbUser.status === 'DISABLED') {
        return null;
      }
      return {
        id: dbUser.id,
        email: dbUser.email,
        name: dbUser.name,
        teamName: dbUser.teamName,
        role: dbUser.role,
        isSuperAdmin: dbUser.role === 'SUPER_ADMIN',
      };
    }

    return actor;
  } catch {
    return null;
  }
}

export async function isAdminAuthenticated(): Promise<boolean> {
  return Boolean(await getAuthenticatedUser());
}

export async function isSuperAdminAuthenticated(): Promise<boolean> {
  const actor = await getAuthenticatedUser();
  return Boolean(actor?.isSuperAdmin);
}

export function createReportShareToken(sessionId: string): string {
  return signValue(`share-report:${sessionId}`).slice(0, 32);
}

export function verifyReportShareToken(sessionId: string, token?: string | null): boolean {
  if (!token || !sessionId) return false;
  const expected = createReportShareToken(sessionId);
  return safeEqual(token, expected);
}
