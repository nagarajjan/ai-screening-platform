import { NextResponse } from 'next/server';
import { getAllSessions, getAllCampaigns, getAllReports, getStorageStatus } from '@/lib/db';

export async function GET(req: Request) {
  try {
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
