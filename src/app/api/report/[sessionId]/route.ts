import { NextResponse } from 'next/server';
import { getSessionById, getCampaignBySlug, getTranscriptTurns, getReportBySessionId, saveScreeningReport } from '@/lib/db';
import { createReportShareToken, getAuthenticatedUser, verifyReportShareToken } from '@/lib/admin-auth';
import {
  buildInsightFactors,
  buildDynamicRecommendationsAndRoadmap,
  buildFallbackReportSections,
  coerceDisplayText,
  coerceStringList,
} from '@/lib/insight-factors';
import fs from 'fs';
import path from 'path';

function maskEmailValue(email?: string): string {
  if (!email || !email.includes('@')) return email ? '***' : '';
  const [user, domain] = email.split('@');
  const visible = user.slice(0, 2);
  return `${visible}${'•'.repeat(Math.max(3, user.length - 2))}@${domain}`;
}

function maskPhoneValue(phone?: string): string {
  if (!phone) return '';
  const digits = phone.replace(/\s+/g, '');
  if (digits.length <= 4) return '••••';
  return `${'•'.repeat(digits.length - 4)}${digits.slice(-4)}`;
}

export async function GET(req: Request, { params }: { params: Promise<{ sessionId: string }> }) {
  try {
    const { sessionId } = await params;
    const { searchParams } = new URL(req.url);
    const shareTokenParam = searchParams.get('shareToken');

    const actor = await getAuthenticatedUser();
    const isAdmin = Boolean(actor);
    const isStakeholder = verifyReportShareToken(sessionId, shareTokenParam);

    if (!isAdmin && !isStakeholder) {
      return NextResponse.json(
        { error: 'Administrator verification or valid stakeholder share link is required to view this report.' },
        { status: 401 }
      );
    }

    const accessMode = isAdmin ? 'admin' : 'stakeholder';
    const shareToken = isAdmin ? createReportShareToken(sessionId) : undefined;

    // Check seed files directly if matching sample-leader-001
    if (sessionId === 'sample-leader-001') {
      const existingSavedSample = await getReportBySessionId(sessionId);
      try {
        const seedPath = path.join(process.cwd(), 'data', 'seeds', 'ai-adoption-leader.json');
        if (fs.existsSync(seedPath)) {
          const raw = fs.readFileSync(seedPath, 'utf-8');
          const seed = JSON.parse(raw);
          const sample = seed.sample_completed_report;
          const camp = seed.campaign;

          const sampleFactors = buildInsightFactors({
            age: 38,
            country: "Singapore / APAC",
            domainCategory: camp.domain_category,
            gatekeeperResponses: {
              region_eligibility: "Singapore / APAC",
              leadership_tenure: true,
              work_mode: ["Full-Time / Direct", "Hybrid"],
            },
            categoryBreakdowns: (sample.category_insights || []).map((c: any) => ({
              category: c.category,
              score: c.score,
              digestedSummary: c.digested_narrative,
            })),
            negativeIndicators: (sample.negative_indicators_and_gaps || []).map((n: any) => ({
              indicator: n.title,
              evidence: n.detail,
            })),
            pointsPercentage: sample.pointsPercentage ?? 94,
          });
          const sampleRecs = buildDynamicRecommendationsAndRoadmap({
            campaignTitle: camp.title,
            domainCategory: camp.domain_category,
            insightFactors: sampleFactors,
            pointsPercentage: sample.pointsPercentage ?? 94,
            aiOptions: sample.strategic_options || [],
            aiRoadmap: sample.progressive_roadmap || [],
          });

          return NextResponse.json({
            sessionId: sample.session_id,
            accessMode,
            ...(shareToken ? { shareToken } : {}),
            adminVerification: existingSavedSample?.adminVerification || { verified: false },
            modality: 'voice',
            candidate_name: sample.candidate_name || "Nagarajan",
            generatedAt: new Date().toISOString(),
            campaignMeta: {
              title: camp.title,
              domainCategory: camp.domain_category,
              audienceType: camp.audience_type,
            },
            gatekeeperSummary: {
              passed: true,
              disqualifyReason: null,
              responses: {
                region_eligibility: "Singapore / APAC",
                leadership_tenure: true,
                work_mode: ["Full-Time / Direct", "Hybrid"],
                comp_expectation: 185000
              },
            },
            verdict_status: sample.status || "HIGHLY_QUALIFIED",
            overall_score: sample.overall_score || 91,
            totalPointsEarned: sample.totalPointsEarned ?? 94,
            totalPointsPossible: sample.totalPointsPossible ?? 100,
            pointsPercentage: sample.pointsPercentage ?? 94,
            questionScorecards: sample.questionScorecards || [
              {
                questionId: "q1",
                category: "Enterprise Vision & Change Leadership",
                questionText: "How do you bridge the gap between technical AI capabilities and frontline adoption?",
                isMandatory: true,
                maxPoints: 25,
                pointsAwarded: 24,
                rubricEvaluation: "Detailed 9-year banking transformation background pairing engineers directly with frontline analysts.",
                scoringExplanation: "Exceptional alignment with change leadership criteria (+24/25 pts)."
              },
              {
                questionId: "q2",
                category: "Pilot-to-Production Execution & ROI",
                questionText: "Walk me through a flagship AI initiative from experimentation to production. How did you prove ROI?",
                isMandatory: true,
                maxPoints: 25,
                pointsAwarded: 25,
                rubricEvaluation: "Proved 75% turnaround reduction in AML/KYC with weekly prompt coaching.",
                scoringExplanation: "Full credit: Quantified operational ROI and mitigated employee displacement fears (+25/25 pts)."
              },
              {
                questionId: "q3",
                category: "Governance, Risk & Speed Balance",
                questionText: "How have you structured AI governance and risk frameworks while staying compliant?",
                isMandatory: true,
                maxPoints: 25,
                pointsAwarded: 22,
                rubricEvaluation: "Parallel InfoSec/Legal embedding during sprint 0 with human-in-the-loop controls.",
                scoringExplanation: "Strong governance design; minor voice phrasing ambiguity noted for panel follow-up (+22/25 pts)."
              },
              {
                questionId: "q4",
                category: "AI Quality, Evaluation & Operating Model",
                questionText: "How do you institutionalize AI quality practices like SME evaluation datasets and hallucination thresholds?",
                isMandatory: true,
                maxPoints: 25,
                pointsAwarded: 23,
                rubricEvaluation: "Curated 80 compliance golden edge-cases, blind UAT rubrics, and 98% accuracy thresholds.",
                scoringExplanation: "Rigorous quality gates and observability rubrics (+23/25 pts)."
              }
            ],
            executive_summary: sample.executive_summary,
            positive_indicators: sample.positive_indicators,
            negative_indicators_and_gaps: sample.negative_indicators_and_gaps,
            category_insights: sample.category_insights,
            insightFactors: sampleFactors,
            strategic_options: sampleRecs.strategicOptions,
            progressive_roadmap: sampleRecs.progressiveRoadmap,
            annotatedTranscript: sample.annotatedTranscript || []
          });
        }
      } catch (e) {
        console.warn("Failed reading sample-leader-001 seed:", e);
      }
    }

    const report = await getReportBySessionId(sessionId);
    const session = await getSessionById(sessionId);
    const campaignSlug = session?.campaignSlug || report?.campaignSlug;
    const campaign = campaignSlug ? await getCampaignBySlug(campaignSlug) : null;
    const turns = await getTranscriptTurns(sessionId);

    if (!report && !session) {
      return NextResponse.json({ error: 'Report not found' }, { status: 404 });
    }

    if (actor && !actor.isSuperAdmin && !isStakeholder) {
      const resourceOwnerId = report?.ownerUserId || session?.ownerUserId || campaign?.ownerUserId;
      if (resourceOwnerId !== actor.id) {
        return NextResponse.json(
          { error: 'You only have permission to view reports belonging to your own screens.' },
          { status: 403 }
        );
      }
    }

    const intake = report?.participantIntake || session?.participantIntake;
    const hidePii = intake?.hidePiiRequested !== false;
    const maskedIntake = intake
      ? {
          displayName: hidePii ? `Participant #${sessionId}` : (intake.displayName || 'Participant'),
          email: maskEmailValue(intake.email),
          age: intake.age,
          country: intake.country,
          phone: intake.phone ? maskPhoneValue(intake.phone) : undefined,
          race: intake.race ? 'Protected (Hidden)' : undefined,
          gender: intake.gender ? 'Protected (Hidden)' : undefined,
          hidePiiRequested: intake.hidePiiRequested,
        }
      : undefined;

    const rawScorecards = report?.questionScorecards || [];
    const dedupScorecardMap = new Map<string, (typeof rawScorecards)[number]>();
    rawScorecards.forEach((sc, idx) => {
      const key = sc.questionId || sc.questionText || `sc_${idx}`;
      dedupScorecardMap.set(key, sc);
    });
    const dedupedScorecards = Array.from(dedupScorecardMap.values());

    const computedInsightFactors =
      report?.insightFactors ||
      buildInsightFactors({
        age: intake?.age,
        country: intake?.country,
        domainCategory: campaign?.domainCategory,
        gatekeeperResponses: session?.stage1Answers || {},
        digestedTurns: turns.map((t) => ({
          questionId: t.questionId,
          insightCategory: t.category,
          digestedSummary: t.aiDigestedSummary,
          rawInput: t.rawParticipantInput,
          pointsAwarded: t.pointsAwarded,
          maxPoints: t.maxPoints,
          matchedNegativeSignals: t.matchedSignals?.negative || [],
        })),
        categoryBreakdowns: report?.categoryBreakdowns || [],
        negativeIndicators: report?.negativeIndicators || [],
        pointsPercentage: report?.pointsPercentage ?? report?.overallScore ?? 85,
      });

    const campaignTitleStr =
      campaign?.title || (campaignSlug ? campaignSlug.replace(/-/g, ' ').toUpperCase() : "Screening Campaign");
    const campaignDomainStr = campaign?.domainCategory || "Enterprise Evaluation";

    const storedOptions = [
      report?.strategicRecommendations?.optionA,
      report?.strategicRecommendations?.optionB,
      report?.strategicRecommendations?.optionC,
    ].filter(Boolean);

    const storedRoadmap = report?.progressiveRoadmap?.horizons && report.progressiveRoadmap.horizons.length > 0
      ? report.progressiveRoadmap.horizons
      : [
          ...(report?.progressiveRoadmap?.immediateAction?.length
            ? [{ objectives: report.progressiveRoadmap.immediateAction }]
            : []),
          ...(report?.progressiveRoadmap?.shortTermFollowUp?.length
            ? [{ objectives: report.progressiveRoadmap.shortTermFollowUp }]
            : []),
          ...(report?.progressiveRoadmap?.longTermMonitoring?.length
            ? [{ objectives: report.progressiveRoadmap.longTermMonitoring }]
            : []),
        ];

    const { strategicOptions, progressiveRoadmap } = buildDynamicRecommendationsAndRoadmap({
      campaignTitle: campaignTitleStr,
      domainCategory: campaignDomainStr,
      insightFactors: computedInsightFactors,
      pointsPercentage: report?.pointsPercentage ?? report?.overallScore ?? 85,
      aiOptions: storedOptions,
      aiRoadmap: storedRoadmap,
    });

    const transcriptSource = turns.length > 0
      ? turns.map((t, i) => ({
          turnIndex: i + 1,
          questionId: t.questionId,
          insightCategory: t.category,
          questionText: t.questionText,
          rawInput: t.rawParticipantInput,
          normalizedInput: t.normalizedParticipantInput,
          candidateComments: t.candidateComments,
          appliedCorrections: t.isNormalized ? [{ from: "term", to: "canonical" }] : [],
          digestedSummary: t.aiDigestedSummary,
          sentimentFlag: t.sentimentFlag,
          pointsAwarded: t.pointsAwarded,
          maxPoints: t.maxPoints,
          audioDataUrl: t.audioDataUrl,
          timestamp: t.timestamp
        }))
      : dedupedScorecards.map((sc, i) => ({
          turnIndex: i + 1,
          questionId: sc.questionId,
          insightCategory: sc.category,
          questionText: sc.questionText,
          rawInput: sc.candidateAnswer || "",
          normalizedInput: sc.candidateAnswer || "",
          candidateComments: sc.candidateComments,
          appliedCorrections: [],
          digestedSummary: sc.rubricEvaluation || sc.scoringExplanation || "",
          sentimentFlag: "POSITIVE",
          pointsAwarded: sc.pointsAwarded,
          maxPoints: sc.maxPoints,
          audioDataUrl: sc.audioDataUrl,
          timestamp: report?.createdAt
        }));

    const dedupTranscriptMap = new Map<string, (typeof transcriptSource)[number]>();
    transcriptSource.forEach((tr, idx) => {
      const key = tr.questionId || tr.questionText || `tr_${idx}`;
      dedupTranscriptMap.set(key, tr);
    });
    const dedupedTranscript = Array.from(dedupTranscriptMap.values()).map((tr, idx) => ({
      ...tr,
      turnIndex: idx + 1,
    }));

    const fallbackSections = buildFallbackReportSections(
      dedupedTranscript.map((tr) => ({
        insightCategory: tr.insightCategory,
        rawInput: tr.rawInput,
        digestedSummary: tr.digestedSummary,
        extractedEntities: [],
        pointsAwarded: tr.pointsAwarded,
        maxPoints: tr.maxPoints,
      }))
    );

    const normalizedPositiveIndicators =
      report?.positiveIndicators && report.positiveIndicators.length > 0
        ? report.positiveIndicators.map((p) => ({
            title: coerceDisplayText(p.indicator) || "Verified Strength",
            evidence: coerceDisplayText(p.evidence),
            category: coerceDisplayText(p.category) || "General",
          }))
        : fallbackSections.positiveIndicators;

    const normalizedNegativeIndicators =
      report?.negativeIndicators && report.negativeIndicators.length > 0
        ? report.negativeIndicators.map((n) => ({
            title: coerceDisplayText(n.indicator) || "Identified Gap",
            detail: coerceDisplayText(n.evidence),
            severity: n.riskLevel === "HIGH" ? "HIGH" : "MODERATE",
          }))
        : fallbackSections.negativeIndicators;

    const normalizedCategoryInsights =
      report?.categoryBreakdowns && report.categoryBreakdowns.length > 0
        ? report.categoryBreakdowns.map((c) => ({
            category: coerceDisplayText(c.category) || "General",
            score: Number(c.score) || 0,
            risk_or_confidence_label: coerceDisplayText(c.status) || "ADEQUATE",
            digested_narrative: coerceDisplayText(c.digestedSummary),
            key_entities_and_metrics: coerceStringList(
              Array.isArray(c.extractedEntities?.metrics)
                ? c.extractedEntities.metrics
                : Object.values(c.extractedEntities || {}).flat()
            ),
          }))
        : fallbackSections.categoryInsights;

    // Convert internal report schema to unified frontend schema
    return NextResponse.json({
      sessionId,
      accessMode,
      ...(shareToken ? { shareToken } : {}),
      adminVerification: report?.adminVerification || { verified: false },
      modelUsed: report?.modelUsed || campaign?.assignedModelId || undefined,
      modality: session?.modality || 'voice',
      candidate_name: hidePii
        ? `Participant #${sessionId}`
        : (coerceDisplayText(report?.candidateName) || session?.participantName || "Participant"),
      candidate_email: isAdmin && !hidePii ? (session?.participantEmail || undefined) : undefined,
      candidate_role: session?.participantRole || undefined,
      maskedIntake,
      rawIntake: isAdmin ? intake : undefined,
      generatedAt: report?.createdAt || session?.completedAt || new Date().toISOString(),
      campaignMeta: {
        title: campaignTitleStr,
        domainCategory: campaignDomainStr,
        audienceType: campaign?.targetAudienceType || "Participants",
      },
      gatekeeperSummary: {
        passed: report ? report.overallStatus !== "DISQUALIFIED" : true,
        disqualifyReason: session?.disqualificationReason || null,
        responses: session?.stage1Answers || {},
      },
      verdict_status: coerceDisplayText(report?.overallStatus) || "QUALIFIED",
      overall_score: Number(report?.overallScore) || 85,
      totalPointsEarned: report?.totalPointsEarned,
      totalPointsPossible: report?.totalPointsPossible,
      pointsPercentage: report?.pointsPercentage,
      questionScorecards: dedupedScorecards.map((sc) => ({
        ...sc,
        category: coerceDisplayText(sc.category) || "General",
        questionText: coerceDisplayText(sc.questionText),
        candidateAnswer: coerceDisplayText(sc.candidateAnswer),
        candidateComments: sc.candidateComments ? coerceDisplayText(sc.candidateComments) : undefined,
        rubricEvaluation: coerceDisplayText(sc.rubricEvaluation),
        scoringExplanation: sc.scoringExplanation ? coerceDisplayText(sc.scoringExplanation) : undefined,
      })),
      insightFactors: computedInsightFactors,
      executive_summary: coerceDisplayText(report?.executiveSynthesis) || "Executive diagnostic assessment.",
      positive_indicators: normalizedPositiveIndicators,
      negative_indicators_and_gaps: normalizedNegativeIndicators,
      category_insights: normalizedCategoryInsights,
      strategic_options: strategicOptions,
      progressive_roadmap: progressiveRoadmap,
      annotatedTranscript: dedupedTranscript.map((tr) => ({
        ...tr,
        insightCategory: coerceDisplayText(tr.insightCategory) || "General",
        questionText: coerceDisplayText(tr.questionText),
        rawInput: coerceDisplayText(tr.rawInput),
        normalizedInput: coerceDisplayText(tr.normalizedInput),
        candidateComments: tr.candidateComments ? coerceDisplayText(tr.candidateComments) : undefined,
        digestedSummary: coerceDisplayText(tr.digestedSummary),
      })),
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(req: Request, { params }: { params: Promise<{ sessionId: string }> }) {
  try {
    const actor = await getAuthenticatedUser();
    if (!actor) {
      return NextResponse.json({ error: 'Authentication required to verify or modify reports.' }, { status: 401 });
    }
    const { sessionId } = await params;
    const body = await req.json();
    const existingReport = await getReportBySessionId(sessionId);

    if (!existingReport) {
      return NextResponse.json({ error: 'Report not found' }, { status: 404 });
    }

    if (!actor.isSuperAdmin) {
      const session = await getSessionById(sessionId);
      const campaignSlug = session?.campaignSlug || existingReport.campaignSlug;
      const campaign = campaignSlug ? await getCampaignBySlug(campaignSlug) : null;
      const resourceOwnerId = existingReport.ownerUserId || session?.ownerUserId || campaign?.ownerUserId;
      if (resourceOwnerId !== actor.id) {
        return NextResponse.json(
          { error: 'You can only verify reports belonging to your own screens.' },
          { status: 403 }
        );
      }
    }

    const updatedVerification = {
      verified: body.verified !== undefined ? Boolean(body.verified) : true,
      verifiedBy: body.verifiedBy || actor.name || 'Administrator',
      verifiedAt: new Date().toISOString(),
      adminNotes: typeof body.adminNotes === 'string' ? body.adminNotes : existingReport.adminVerification?.adminNotes || '',
    };

    const updatedReport = {
      ...existingReport,
      adminVerification: updatedVerification,
    };

    await saveScreeningReport(updatedReport);

    return NextResponse.json({
      success: true,
      adminVerification: updatedVerification,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to update verification' }, { status: 500 });
  }
}
