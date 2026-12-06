import { NextResponse } from 'next/server';
import { getCampaignBySlug, getSessionById, saveSession } from '@/lib/db';
import { Session } from '@/types';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      sessionId: requestedSessionId,
      campaignSlug,
      participantName,
      participantEmail,
      participantRole,
      participantIntake,
      modality,
      stage1Answers,
      disqualified: clientDisqualified,
      disqualificationReason: clientDisqualifyReason,
    } = body;

    if (!campaignSlug) {
      return NextResponse.json({ success: false, error: 'Campaign slug is required' }, { status: 400 });
    }

    const campaign = await getCampaignBySlug(campaignSlug);

    // Evaluate Stage 1 Gatekeeper rules for Hard-Stops
    let isDisqualified = Boolean(clientDisqualified);
    let disqualificationReason: string | undefined = clientDisqualifyReason;

    if (!isDisqualified && campaign?.gatekeeperQuestions && stage1Answers) {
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

    const sessionId = requestedSessionId || `INTV-${Date.now().toString().slice(-6)}`;
    const existing = await getSessionById(sessionId);

    const session: Session = {
      id: sessionId,
      campaignSlug,
      ownerUserId: campaign?.ownerUserId || existing?.ownerUserId,
      ownerName: campaign?.ownerName || existing?.ownerName,
      ownerTeam: campaign?.ownerTeam || existing?.ownerTeam,
      participantName: participantName || existing?.participantName || 'Participant',
      participantEmail: participantEmail || existing?.participantEmail || '',
      participantRole: participantRole || existing?.participantRole || '',
      ...(participantIntake ? { participantIntake } : existing?.participantIntake ? { participantIntake: existing.participantIntake } : {}),
      modality: modality === 'voice' || modality === 'VOICE' ? 'voice' : 'text',
      status: isDisqualified ? 'DISQUALIFIED' : 'IN_PROGRESS',
      disqualificationReason,
      stage1Answers: stage1Answers || existing?.stage1Answers || {},
      currentQuestionIndex: existing?.currentQuestionIndex || 0,
      createdAt: existing?.createdAt || new Date().toISOString(),
      completedAt: isDisqualified ? new Date().toISOString() : undefined,
    };

    await saveSession(session);

    return NextResponse.json({
      success: true,
      session,
      isDisqualified,
      disqualificationReason,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
