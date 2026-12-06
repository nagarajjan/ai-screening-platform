import { NextRequest, NextResponse } from 'next/server';
import {
  ADMIN_COOKIE_NAME,
  createAdminCookieToken,
  createSessionCookieToken,
  getAdminPasscode,
  getAuthenticatedUser,
  usingDefaultPasscode,
  verifyPassword,
} from '@/lib/admin-auth';
import { getUserByEmail } from '@/lib/db';

export async function GET() {
  const user = await getAuthenticatedUser();
  return NextResponse.json({
    authenticated: Boolean(user),
    user,
    usingDefaultPasscode: usingDefaultPasscode(),
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const passcode = typeof body?.passcode === 'string' ? body.passcode.trim() : '';
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body?.password === 'string' ? body.password : '';

    // Mode A: User Account Login (Email + Password)
    if (email) {
      if (!password) {
        return NextResponse.json(
          { success: false, error: 'Password is required.' },
          { status: 400 }
        );
      }

      // Allow Super Admin convenience login via "superadmin" + ADMIN_PASSCODE
      if (
        (email === 'superadmin' || email === 'superadmin@platform.local' || email === 'admin') &&
        password === getAdminPasscode()
      ) {
        const token = createAdminCookieToken();
        const actor = {
          id: 'super-admin',
          email: 'superadmin@platform.local',
          name: 'Super Administrator',
          teamName: 'Platform Administration',
          role: 'SUPER_ADMIN' as const,
          isSuperAdmin: true,
        };
        const res = NextResponse.json({ success: true, authenticated: true, user: actor });
        res.cookies.set(ADMIN_COOKIE_NAME, token, {
          httpOnly: true,
          sameSite: 'lax',
          secure: process.env.NODE_ENV === 'production',
          path: '/',
          maxAge: 60 * 60 * 24 * 7,
        });
        return res;
      }

      const dbUser = await getUserByEmail(email);
      if (!dbUser || !verifyPassword(password, dbUser.passwordHash)) {
        return NextResponse.json(
          { success: false, error: 'Invalid email or password.' },
          { status: 401 }
        );
      }

      if (dbUser.status === 'DISABLED') {
        return NextResponse.json(
          { success: false, error: 'This account has been disabled by a Super Administrator.' },
          { status: 403 }
        );
      }

      const token = createSessionCookieToken({
        id: dbUser.id,
        email: dbUser.email,
        name: dbUser.name,
        teamName: dbUser.teamName,
        role: dbUser.role,
      });

      const actor = {
        id: dbUser.id,
        email: dbUser.email,
        name: dbUser.name,
        teamName: dbUser.teamName,
        role: dbUser.role,
        isSuperAdmin: dbUser.role === 'SUPER_ADMIN',
      };

      const res = NextResponse.json({ success: true, authenticated: true, user: actor });
      res.cookies.set(ADMIN_COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
        maxAge: 60 * 60 * 24 * 7,
      });
      return res;
    }

    // Mode B: Root Super Administrator Passcode Login
    if (!passcode || passcode !== getAdminPasscode()) {
      return NextResponse.json(
        { success: false, error: 'Invalid administrator passcode or credentials.' },
        { status: 401 }
      );
    }

    const token = createAdminCookieToken();
    const actor = {
      id: 'super-admin',
      email: 'superadmin@platform.local',
      name: 'Super Administrator',
      teamName: 'Platform Administration',
      role: 'SUPER_ADMIN' as const,
      isSuperAdmin: true,
    };
    const res = NextResponse.json({ success: true, authenticated: true, user: actor });
    res.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Authentication error' },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const res = NextResponse.json({ success: true, authenticated: false, user: null });
  res.cookies.set(ADMIN_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
  return res;
}
