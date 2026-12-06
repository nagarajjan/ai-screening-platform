import { NextRequest, NextResponse } from 'next/server';
import {
  deleteUser,
  getAllCampaigns,
  getAllReports,
  getAllUsers,
  getStorageStatus,
  getUserByEmail,
  getUserById,
  saveUser,
} from '@/lib/db';
import { getAuthenticatedUser, hashPassword } from '@/lib/admin-auth';
import { PlatformUser, PublicUserProfile, UserRole } from '@/types';

function toPublicProfile(u: PlatformUser): PublicUserProfile {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    teamName: u.teamName,
    role: u.role,
    status: u.status,
    createdAt: u.createdAt,
  };
}

export async function GET() {
  try {
    const actor = await getAuthenticatedUser();
    if (!actor) {
      return NextResponse.json({ success: false, error: 'Authentication required' }, { status: 401 });
    }
    if (!actor.isSuperAdmin) {
      return NextResponse.json(
        { success: false, error: 'Super Administrator role required to manage users.' },
        { status: 403 }
      );
    }

    const [users, campaigns, reports] = await Promise.all([
      getAllUsers(),
      getAllCampaigns(),
      getAllReports(),
    ]);

    const enriched = users.map((u) => {
      const userCampaigns = campaigns.filter((c) => c.ownerUserId === u.id);
      const userReports = reports.filter(
        (r) =>
          r.ownerUserId === u.id ||
          userCampaigns.some((c) => c.slug.toLowerCase() === (r.campaignSlug || '').toLowerCase())
      );
      return {
        ...toPublicProfile(u),
        campaignCount: userCampaigns.length,
        reportCount: userReports.length,
      };
    });

    return NextResponse.json({
      success: true,
      users: enriched,
      storage: getStorageStatus(),
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Failed loading users' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const actor = await getAuthenticatedUser();
    if (!actor) {
      return NextResponse.json({ success: false, error: 'Authentication required' }, { status: 401 });
    }
    if (!actor.isSuperAdmin) {
      return NextResponse.json(
        { success: false, error: 'Only a Super Administrator can create user accounts.' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const name = typeof body?.name === 'string' ? body.name.trim() : '';
    const teamName = typeof body?.teamName === 'string' ? body.teamName.trim() : '';
    const password = typeof body?.password === 'string' ? body.password : '';
    const role: UserRole = body?.role === 'SUPER_ADMIN' ? 'SUPER_ADMIN' : 'USER';

    if (!email || !email.includes('@')) {
      return NextResponse.json({ success: false, error: 'A valid email address is required.' }, { status: 400 });
    }
    if (!name) {
      return NextResponse.json({ success: false, error: 'Full name is required.' }, { status: 400 });
    }
    if (!password || password.length < 6) {
      return NextResponse.json(
        { success: false, error: 'Password must be at least 6 characters.' },
        { status: 400 }
      );
    }

    const existing = await getUserByEmail(email);
    if (existing) {
      return NextResponse.json(
        { success: false, error: `A user with email "${email}" already exists.` },
        { status: 409 }
      );
    }

    const now = new Date().toISOString();
    const newUser: PlatformUser = {
      id: `usr_${Date.now().toString(36)}_${Math.floor(Math.random() * 1000)}`,
      email,
      name,
      teamName: teamName || 'General Team',
      role,
      status: 'ACTIVE',
      passwordHash: hashPassword(password),
      createdBy: actor.id,
      createdAt: now,
      updatedAt: now,
    };

    const saved = await saveUser(newUser);
    return NextResponse.json({
      success: true,
      user: {
        ...toPublicProfile(saved),
        campaignCount: 0,
        reportCount: 0,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Failed creating user' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const actor = await getAuthenticatedUser();
    if (!actor) {
      return NextResponse.json({ success: false, error: 'Authentication required' }, { status: 401 });
    }
    if (!actor.isSuperAdmin) {
      return NextResponse.json(
        { success: false, error: 'Only a Super Administrator can update user accounts.' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const id = typeof body?.id === 'string' ? body.id.trim() : '';
    if (!id) {
      return NextResponse.json({ success: false, error: 'User id is required.' }, { status: 400 });
    }

    const existing = await getUserById(id);
    if (!existing) {
      return NextResponse.json({ success: false, error: 'User not found.' }, { status: 404 });
    }

    const updated: PlatformUser = {
      ...existing,
      ...(typeof body.name === 'string' && body.name.trim() ? { name: body.name.trim() } : {}),
      ...(typeof body.teamName === 'string' ? { teamName: body.teamName.trim() } : {}),
      ...(body.role === 'SUPER_ADMIN' || body.role === 'USER' ? { role: body.role } : {}),
      ...(body.status === 'ACTIVE' || body.status === 'DISABLED' ? { status: body.status } : {}),
      ...(typeof body.password === 'string' && body.password.length >= 6
        ? { passwordHash: hashPassword(body.password) }
        : {}),
      updatedAt: new Date().toISOString(),
    };

    const saved = await saveUser(updated);
    return NextResponse.json({
      success: true,
      user: toPublicProfile(saved),
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Failed updating user' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const actor = await getAuthenticatedUser();
    if (!actor) {
      return NextResponse.json({ success: false, error: 'Authentication required' }, { status: 401 });
    }
    if (!actor.isSuperAdmin) {
      return NextResponse.json(
        { success: false, error: 'Only a Super Administrator can delete user accounts.' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id') || '';
    if (!id || id === 'super-admin' || id === actor.id) {
      return NextResponse.json({ success: false, error: 'Cannot delete active Super Admin session.' }, { status: 400 });
    }

    const deleted = await deleteUser(id);
    if (!deleted) {
      return NextResponse.json({ success: false, error: 'User not found.' }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Failed deleting user' }, { status: 500 });
  }
}
