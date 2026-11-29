import { NextResponse } from 'next/server';
import { getAllSessions, getAllCampaigns, getAllReports } from '@/lib/db';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const slug = searchParams.get('slug') || undefined;

    const sessions = getAllSessions(slug);
    const campaigns = getAllCampaigns();
    const reports = getAllReports();

    return NextResponse.json({
      success: true,
      sessions,
      campaigns,
      reports
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
