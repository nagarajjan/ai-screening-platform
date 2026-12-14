import { NextResponse } from 'next/server';
import { getCampaignBySlug, deleteCampaign } from '@/lib/db';
import { getAuthenticatedUser } from '@/lib/admin-auth';

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params;
    const campaign = await getCampaignBySlug(slug);
    if (!campaign) {
      return NextResponse.json({ success: false, error: 'Campaign not found' }, { status: 404 });
    }
    // Never expose other participants' roster/emails to candidate screening links
    const sanitizedCampaign = {
      ...campaign,
      participantRoster: undefined,
    };
    return NextResponse.json({ success: true, campaign: sanitizedCampaign });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const actor = await getAuthenticatedUser();
    if (!actor) {
      return NextResponse.json({ success: false, error: 'Authentication required' }, { status: 401 });
    }
    const { slug } = await params;
    const { searchParams } = new URL(req.url);
    const deleteSurveysParam = searchParams.get('deleteSurveys');
    const deleteSurveys = deleteSurveysParam !== 'false';

    const existing = await getCampaignBySlug(slug);
    if (!existing) {
      return NextResponse.json({ success: false, error: 'Screen / campaign not found' }, { status: 404 });
    }
    if (!actor.isSuperAdmin && existing.ownerUserId !== actor.id) {
      return NextResponse.json(
        { success: false, error: 'Only a Super Admin or the screen owner can delete this screen.' },
        { status: 403 }
      );
    }

    const result = await deleteCampaign(slug, { deleteSurveys });
    if (!result.deletedCampaign) {
      return NextResponse.json({ success: false, error: 'Screen / campaign not found' }, { status: 404 });
    }
    return NextResponse.json({
      success: true,
      deletedCampaign: result.deletedCampaign,
      deletedSessionsCount: result.deletedSessionsCount,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
