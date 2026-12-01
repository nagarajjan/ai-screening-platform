import { NextResponse } from 'next/server';
import { getCampaignBySlug, getSessionById, saveSession } from '@/lib/db';
import { Session, GatekeeperQuestion } from '@/types';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { campaignSlug, participantName, participantEmail, modality, stage1Answers } = body;

    if (!campaignSlug) {
      return NextResponse.json({ success: false, error: 'Campaign slug is required' }, { status: 400 });
    }

    const campaign = await getCampaignBySlug(campaignSlug);
    if (!campaign) {
      return NextResponse.json({ success: false, error: 'Campaign not found' }, { status: 404 });
    }

    // Evaluate Stage 1 Gatekeeper rules for Hard-Stops
    let isDisqualified = false;
    let disqualificationReason: string | undefined = undefined;

    if (campaign.gatekeeperQuestions && stage1Answers) {
      for (const gk of campaign.gatekeeperQuestions) {
        if (!gk.hardStop) continue;
        const answer = stage1Answers[gk.id];
        const { operator, value, disqualificationReason: reason } = gk.hardStop;

        if (operator === 'equals' && answer === value) {
          isDisqualified = true;
          disqualificationReason = reason;
          break;
        } else if (operator === 'not_equals' && answer !== value) {
          isDisqualified = true;
          disqualificationReason = reason;
          break;
        } else if (operator === 'less_than' && Number(answer) < Number(value)) {
          isDisqualified = true;
          disqualificationReason = reason;
          break;
        } else if (operator === 'greater_than' && Number(answer) > Number(value)) {
          isDisqualified = true;
          disqualificationReason = reason;
          break;
        }
      }
    }

    const sessionId = `sess-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const session: Session = {
      id: sessionId,
      campaignSlug,
      participantName: participantName || 'Anonymous Participant',
      participantEmail: participantEmail || '',
      modality: modality || 'text',
      status: isDisqualified ? 'DISQUALIFIED' : 'IN_PROGRESS',
      disqualificationReason,
      stage1Answers: stage1Answers || {},
      currentQuestionIndex: 0,
      createdAt: new Date().toISOString(),
      completedAt: isDisqualified ? new Date().toISOString() : undefined
    };

    await saveSession(session);

    return NextResponse.json({
      success: true,
      session,
      isDisqualified,
      disqualificationReason
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
