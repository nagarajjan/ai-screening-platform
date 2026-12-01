import { NextResponse } from 'next/server';
import { getCampaignBySlug, getSessionById, saveSession, getTranscriptTurns, saveScreeningReport } from '@/lib/db';
import { compileScreeningReport } from '@/lib/gemini';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { sessionId } = body;

    if (!sessionId) {
      return NextResponse.json({ success: false, error: 'Session ID is required' }, { status: 400 });
    }

    const session = await getSessionById(sessionId);
    if (!session) {
      return NextResponse.json({ success: false, error: 'Session not found' }, { status: 404 });
    }

    const campaign = await getCampaignBySlug(session.campaignSlug);
    if (!campaign) {
      return NextResponse.json({ success: false, error: 'Campaign not found' }, { status: 404 });
    }

    const turns = await getTranscriptTurns(sessionId);

    // Compile comprehensive report
    const report = await compileScreeningReport({
      campaign,
      sessionId,
      stage1Answers: session.stage1Answers,
      turns
    });

    await saveScreeningReport(report);

    // Update session status to COMPLETED
    session.status = 'COMPLETED';
    session.completedAt = new Date().toISOString();
    await saveSession(session);

    return NextResponse.json({
      success: true,
      report,
      session
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
