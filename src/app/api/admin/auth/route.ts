import { NextRequest, NextResponse } from 'next/server';
import {
  ADMIN_COOKIE_NAME,
  createAdminCookieToken,
  getAdminPasscode,
  isAdminAuthenticated,
  usingDefaultPasscode,
} from '@/lib/admin-auth';

export async function GET() {
  const authenticated = await isAdminAuthenticated();
  return NextResponse.json({
    authenticated,
    usingDefaultPasscode: usingDefaultPasscode(),
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const passcode = typeof body?.passcode === 'string' ? body.passcode.trim() : '';

    if (!passcode || passcode !== getAdminPasscode()) {
      return NextResponse.json(
        { success: false, error: 'Invalid administrator passcode.' },
        { status: 401 }
      );
    }

    const token = createAdminCookieToken();
    const res = NextResponse.json({ success: true, authenticated: true });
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
  const res = NextResponse.json({ success: true, authenticated: false });
  res.cookies.set(ADMIN_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
  return res;
}
