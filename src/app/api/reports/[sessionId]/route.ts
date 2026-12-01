import { NextResponse } from 'next/server';
import { getSessionById, getCampaignBySlug, getTranscriptTurns, getReportBySessionId } from '@/lib/db';

export async function GET(req: Request, { params }: { params: Promise<{ sessionId: string }> }) {
  try {
    const { sessionId } = await params;

    const session = await getSessionById(sessionId);
    if (!session) {
      return NextResponse.json({ success: false, error: 'Session not found' }, { status: 404 });
    }

    const campaign = await getCampaignBySlug(session.campaignSlug);
    const turns = await getTranscriptTurns(sessionId);
    const report = await getReportBySessionId(sessionId);

    return NextResponse.json({
      success: true,
      session,
      campaign,
      turns,
      report
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
