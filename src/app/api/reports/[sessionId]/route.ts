import { NextResponse } from 'next/server';
import { getSessionById, getCampaignBySlug, getTranscriptTurns, getReportBySessionId } from '@/lib/db';
import { getAuthenticatedUser } from '@/lib/admin-auth';

export async function GET(req: Request, { params }: { params: Promise<{ sessionId: string }> }) {
  try {
    const actor = await getAuthenticatedUser();
    if (!actor) {
      return NextResponse.json({ success: false, error: 'Authentication required' }, { status: 401 });
    }
    const { sessionId } = await params;

    const session = await getSessionById(sessionId);
    if (!session) {
      return NextResponse.json({ success: false, error: 'Session not found' }, { status: 404 });
    }

    const campaign = await getCampaignBySlug(session.campaignSlug);
    const turns = await getTranscriptTurns(sessionId);
    const report = await getReportBySessionId(sessionId);

    if (!actor.isSuperAdmin) {
      const resourceOwnerId = report?.ownerUserId || session.ownerUserId || campaign?.ownerUserId;
      if (resourceOwnerId !== actor.id) {
        return NextResponse.json(
          { success: false, error: 'Access denied to another user’s session report' },
          { status: 403 }
        );
      }
    }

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
