import crypto from 'crypto';
import { cookies } from 'next/headers';

export const ADMIN_COOKIE_NAME = 'diagnosticos_admin_token';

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

export function createAdminCookieToken(): string {
  const expiresAt = Date.now() + 1000 * 60 * 60 * 24 * 7; // 7 days
  const payload = `admin:${expiresAt}`;
  const sig = signValue(payload);
  return `${expiresAt}.${sig}`;
}

export function verifyAdminCookieToken(token?: string | null): boolean {
  if (!token || !token.includes('.')) return false;
  const [expStr, sig] = token.split('.');
  const expiresAt = Number(expStr);
  if (!expiresAt || Number.isNaN(expiresAt) || Date.now() > expiresAt) {
    return false;
  }
  const expectedSig = signValue(`admin:${expiresAt}`);
  return safeEqual(sig, expectedSig);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
    return verifyAdminCookieToken(token);
  } catch {
    return false;
  }
}

export function createReportShareToken(sessionId: string): string {
  return signValue(`share-report:${sessionId}`).slice(0, 32);
}

export function verifyReportShareToken(sessionId: string, token?: string | null): boolean {
  if (!token || !sessionId) return false;
  const expected = createReportShareToken(sessionId);
  return safeEqual(token, expected);
}
