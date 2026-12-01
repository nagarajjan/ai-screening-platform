import { NextResponse } from 'next/server';
import { generateScreeningBlueprint } from '@/lib/gemini';
import { isAdminAuthenticated } from '@/lib/admin-auth';

export async function POST(req: Request) {
  try {
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json({ success: false, error: 'Administrator authentication required' }, { status: 401 });
    }
    const body = await req.json();
    const { domainCategory, customCategory, targetAudienceType, screeningObjective, audienceBackgroundDetails, insightCategories } = body;

    if (!domainCategory || !screeningObjective) {
      return NextResponse.json(
        { success: false, error: 'Domain Category and Screening Objective are required.' },
        { status: 400 }
      );
    }

    const blueprint = await generateScreeningBlueprint({
      domainCategory,
      customCategory,
      targetAudienceType: targetAudienceType || 'Participants',
      screeningObjective,
      audienceBackgroundDetails,
      insightCategories
    });

    return NextResponse.json({ success: true, blueprint });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
