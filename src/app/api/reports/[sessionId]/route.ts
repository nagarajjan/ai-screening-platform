import { NextResponse } from 'next/server';
import { getSessionById, getCampaignBySlug, getTranscriptTurns, getReportBySessionId } from '@/lib/db';

export async function GET(req: Request, { params }: { params: Promise<{ sessionId: string }> | { sessionId: string } }) {
  try {
    const resolvedParams = await params;
    const sessionId = resolvedParams.sessionId;

    const session = getSessionById(sessionId);
    if (!session) {
      return NextResponse.json({ success: false, error: 'Session not found' }, { status: 404 });
    }

    const campaign = getCampaignBySlug(session.campaignSlug);
    const turns = getTranscriptTurns(sessionId);
    const report = getReportBySessionId(sessionId);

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
