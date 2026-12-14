import { NextResponse } from 'next/server';
import {
  getAllSessions,
  getAllCampaigns,
  getAllReports,
  getCampaignBySlug,
  saveSession,
  deleteSurveysBySessionIds,
  getStorageStatus,
} from '@/lib/db';
import { createReportShareToken, getAuthenticatedUser } from '@/lib/admin-auth';
import { buildInsightFactors } from '@/lib/insight-factors';
import { Session } from '@/types';

export async function GET(req: Request) {
  try {
    const actor = await getAuthenticatedUser();
    if (!actor) {
      return NextResponse.json({ success: false, error: 'Authentication required' }, { status: 401 });
    }
    const { searchParams } = new URL(req.url);
    const slug = searchParams.get('slug') || undefined;

    const [allSessions, allCampaigns, allReports] = await Promise.all([
      getAllSessions(slug),
      getAllCampaigns(),
      getAllReports(),
    ]);
    const storage = getStorageStatus();

    const campaigns = actor.isSuperAdmin
      ? allCampaigns
      : allCampaigns.filter((c) => c.ownerUserId === actor.id);

    const ownedSlugSet = new Set(campaigns.map((c) => c.slug.toLowerCase()));

    const sessions = actor.isSuperAdmin
      ? allSessions
      : allSessions.filter(
          (s) => s.ownerUserId === actor.id || ownedSlugSet.has((s.campaignSlug || '').toLowerCase())
        );

    const reports = actor.isSuperAdmin
      ? allReports
      : allReports.filter(
          (r) => r.ownerUserId === actor.id || ownedSlugSet.has((r.campaignSlug || '').toLowerCase())
        );

    // Enrich any legacy reports missing insightFactors and generate shareTokens
    const enrichedReports = reports.map((r) => {
      if (r.insightFactors) return r;
      const sess = sessions.find((s) => s.id === r.sessionId);
      const camp = campaigns.find((c) => c.slug.toLowerCase() === (r.campaignSlug || '').toLowerCase());
      const intake = r.participantIntake || sess?.participantIntake;
      return {
        ...r,
        insightFactors: buildInsightFactors({
          age: intake?.age,
          country: intake?.country,
          domainCategory: camp?.domainCategory,
          gatekeeperResponses: sess?.stage1Answers || {},
          categoryBreakdowns: r.categoryBreakdowns || [],
          negativeIndicators: r.negativeIndicators || [],
          pointsPercentage: r.pointsPercentage ?? r.overallScore ?? 85,
        }),
      };
    });

    const shareTokens: Record<string, string> = {};
    for (const r of enrichedReports) {
      shareTokens[r.sessionId] = createReportShareToken(r.sessionId);
    }

    return NextResponse.json({
      success: true,
      currentUser: actor,
      sessions,
      campaigns,
      reports: enrichedReports,
      shareTokens,
      storage,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// Create a tracked NOT_STARTED invitation session when Admin / Campaign Owner shares link via Email / Text (SMS) / WhatsApp
export async function POST(req: Request) {
  try {
    const actor = await getAuthenticatedUser();
    if (!actor) {
      return NextResponse.json({ success: false, error: 'Authentication required' }, { status: 401 });
    }

    const body = await req.json();
    const {
      sessionId,
      campaignSlug,
      participantName,
      participantEmail,
      participantPhone,
      participantRole,
      modality = 'voice',
    } = body;

    if (!campaignSlug) {
      return NextResponse.json({ success: false, error: 'campaignSlug is required' }, { status: 400 });
    }

    const camp = await getCampaignBySlug(campaignSlug);
    if (camp && !actor.isSuperAdmin && camp.ownerUserId !== actor.id) {
      return NextResponse.json(
        { success: false, error: 'You can only send team invites for your own campaigns.' },
        { status: 403 }
      );
    }

    const newSessionId = sessionId || `INTV-${Date.now().toString().slice(-6)}`;
    const session: Session = {
      id: newSessionId,
      campaignSlug,
      ownerUserId: camp?.ownerUserId || actor.id,
      ownerName: camp?.ownerName || actor.name,
      ownerTeam: camp?.ownerTeam || actor.teamName,
      participantName: participantName || 'Invited Participant',
      participantEmail: participantEmail || '',
      participantRole: participantRole || '',
      participantIntake: participantEmail || participantPhone
        ? {
            displayName: participantName || 'Invited Participant',
            email: participantEmail || '',
            age: '',
            country: '',
            phone: participantPhone || undefined,
            hidePiiRequested: true,
          }
        : undefined,
      modality: modality === 'text' ? 'text' : 'voice',
      status: 'NOT_STARTED',
      stage1Answers: {},
      currentQuestionIndex: 0,
      createdAt: new Date().toISOString(),
    };

    const saved = await saveSession(session);
    return NextResponse.json({
      success: true,
      session: saved,
      storage: getStorageStatus(),
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// Super Admin: Permanently delete one or selected surveys (sessions, transcripts & reports)
export async function DELETE(req: Request) {
  try {
    const actor = await getAuthenticatedUser();
    if (!actor) {
      return NextResponse.json({ success: false, error: 'Authentication required' }, { status: 401 });
    }
    if (!actor.isSuperAdmin) {
      return NextResponse.json(
        { success: false, error: 'Only a Super Administrator can permanently remove surveys from the database.' },
        { status: 403 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const rawIds: unknown = body?.sessionIds ?? (body?.sessionId ? [body.sessionId] : []);
    const sessionIds = Array.isArray(rawIds)
      ? rawIds.map((id) => String(id || '').trim()).filter(Boolean)
      : [];

    if (sessionIds.length === 0) {
      return NextResponse.json(
        { success: false, error: 'At least one sessionId is required for deletion.' },
        { status: 400 }
      );
    }

    const result = await deleteSurveysBySessionIds(sessionIds);
    return NextResponse.json({
      success: true,
      deletedCount: result.deletedCount,
      deletedIds: result.deletedIds,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message || 'Failed to delete surveys' }, { status: 500 });
  }
}
