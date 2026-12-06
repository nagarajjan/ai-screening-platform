import { NextResponse } from 'next/server';
import { getAllCampaigns, getCampaignBySlug, saveCampaign, getStorageStatus } from '@/lib/db';
import { Campaign } from '@/types';
import { getAuthenticatedUser } from '@/lib/admin-auth';

export async function GET() {
  try {
    const actor = await getAuthenticatedUser();
    if (!actor) {
      return NextResponse.json({ success: false, error: 'Authentication required' }, { status: 401 });
    }
    const allCampaigns = await getAllCampaigns();
    const campaigns = actor.isSuperAdmin
      ? allCampaigns
      : allCampaigns.filter((c) => c.ownerUserId === actor.id);
    const storage = getStorageStatus();
    return NextResponse.json({ success: true, campaigns, storage });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const actor = await getAuthenticatedUser();
    if (!actor) {
      return NextResponse.json({ success: false, error: 'Authentication required to publish campaigns and share links' }, { status: 401 });
    }
    const body = await req.json();
    if (!body.title || !body.domainCategory) {
      return NextResponse.json({ success: false, error: 'Title and Domain Category are required' }, { status: 400 });
    }

    // Generate unique slug if not provided
    const slug = body.slug
      ? body.slug.toLowerCase().replace(/[^a-z0-9-_]/g, '-')
      : body.title.toLowerCase().replace(/[^a-z0-9]/g, '-').slice(0, 30) + '-' + Math.floor(Math.random() * 1000);

    const existing = await getCampaignBySlug(slug);
    if (existing && !actor.isSuperAdmin && existing.ownerUserId && existing.ownerUserId !== actor.id) {
      return NextResponse.json(
        { success: false, error: 'A campaign with this slug is owned by another user.' },
        { status: 403 }
      );
    }

    const campaign: Campaign = {
      id: body.id || existing?.id || `camp-${Date.now()}`,
      slug,
      title: body.title,
      domainCategory: body.domainCategory,
      customCategory: body.customCategory || '',
      screeningObjective: body.screeningObjective || 'Screen candidates or participants according to domain standards.',
      agentPersona: body.agentPersona || {
        name: 'Alex (Screening AI)',
        tone: 'Professional, polite, objective',
        greeting: 'Welcome! I will guide you through this conversational screening.'
      },
      targetAudienceType: body.targetAudienceType || 'General Participants',
      audienceBackgroundDetails: body.audienceBackgroundDetails || {
        inclusionRules: [],
        exclusionRules: [],
        demographics: '',
        eligibilityConstraints: ''
      },
      gatekeeperQuestions: body.gatekeeperQuestions || [],
      insightCategories: body.insightCategories || ['General Competency', 'Compliance', 'Risk Assessment'],
      questions: body.questions || [],
      asrNormalizationMap: body.asrNormalizationMap || {},
      piiConfig: body.piiConfig || {
        collectEmail: true,
        collectAge: true,
        collectCountry: true,
        collectPhone: true,
        collectRace: true,
        collectGender: true,
        hidePiiFromAiAndReports: true
      },
      assignedModelId: body.assignedModelId || '',
      ollamaModelTag: body.ollamaModelTag || '',
      ollamaBaseUrl: body.ollamaBaseUrl || '',
      ownerUserId: existing?.ownerUserId || actor.id,
      ownerName: existing?.ownerName || actor.name,
      ownerEmail: existing?.ownerEmail || actor.email,
      ownerTeam: existing?.ownerTeam || actor.teamName,
      status: body.status || 'active',
      createdAt: body.createdAt || existing?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const saved = await saveCampaign(campaign);
    const storage = getStorageStatus();
    return NextResponse.json({ success: true, campaign: saved, storage });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
