import { NextResponse } from 'next/server';
import { getAllSessions, getAllCampaigns, getAllReports, saveSession, getStorageStatus } from '@/lib/db';
import { createReportShareToken, isAdminAuthenticated } from '@/lib/admin-auth';
import { buildInsightFactors } from '@/lib/insight-factors';
import { Session } from '@/types';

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

// Create a tracked NOT_STARTED invitation session when Admin shares link via Email / Text (SMS) / WhatsApp
export async function POST(req: Request) {
  try {
    const isAdmin = await isAdminAuthenticated();
    if (!isAdmin) {
      return NextResponse.json({ success: false, error: 'Administrator authentication required' }, { status: 401 });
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

    const newSessionId = sessionId || `INTV-${Date.now().toString().slice(-6)}`;
    const session: Session = {
      id: newSessionId,
      campaignSlug,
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
