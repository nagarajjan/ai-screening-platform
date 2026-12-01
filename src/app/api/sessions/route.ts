import { NextResponse } from 'next/server';
import { getAllSessions, getAllCampaigns, getAllReports, getStorageStatus } from '@/lib/db';
import { isAdminAuthenticated } from '@/lib/admin-auth';

export async function GET(req: Request) {
  try {
    const isAdmin = await isAdminAuthenticated();
    if (!isAdmin) {
      return NextResponse.json({ success: false, error: 'Administrator authentication required' }, { status: 401 });
    }
    const { searchParams } = new URL(req.url);
    const slug = searchParams.get('slug') || undefined;

    const [sessions, campaigns, reports] = await Promise.all([
      getAllSessions(slug),
      getAllCampaigns(),
      getAllReports(),
    ]);
    const storage = getStorageStatus();

    return NextResponse.json({
      success: true,
      sessions,
      campaigns,
      reports,
      storage,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
