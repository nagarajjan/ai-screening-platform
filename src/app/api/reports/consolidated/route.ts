import { NextRequest, NextResponse } from 'next/server';
import {
  getAllCampaigns,
  getAllReports,
  getAllSessions,
  getTranscriptTurns,
} from '@/lib/db';
import { getAuthenticatedUser } from '@/lib/admin-auth';
import { callConfiguredAI } from '@/lib/ai-client';
import {
  buildDynamicRecommendationsAndRoadmap,
  buildFallbackReportSections,
  buildInsightFactors,
  coerceDisplayText,
  coerceStringList,
} from '@/lib/insight-factors';

export type ConsolidatedDatePreset = 'ALL' | 'TODAY' | '7D' | '30D' | 'CUSTOM';

interface ConsolidatedRequestBody {
  category?: string;
  datePreset?: ConsolidatedDatePreset;
  startDate?: string;
  endDate?: string;
  scope?: 'all' | 'selected';
  sessionIds?: string[];
  runAiSynthesis?: boolean;
}

function matchesDateFilter(
  timestampIso: string,
  preset: ConsolidatedDatePreset,
  startDate?: string,
  endDate?: string
): boolean {
  if (preset === 'ALL' && !startDate && !endDate) return true;
  const ts = new Date(timestampIso).getTime();
  if (Number.isNaN(ts)) return true;

  const now = Date.now();
  if (preset === 'TODAY') return now - ts <= 86400000;
  if (preset === '7D') return now - ts <= 7 * 86400000;
  if (preset === '30D') return now - ts <= 30 * 86400000;

  if (preset === 'CUSTOM' || startDate || endDate) {
    if (startDate) {
      const startMs = new Date(`${startDate}T00:00:00.000`).getTime();
      if (!Number.isNaN(startMs) && ts < startMs) return false;
    }
    if (endDate) {
      const endMs = new Date(`${endDate}T23:59:59.999`).getTime();
      if (!Number.isNaN(endMs) && ts > endMs) return false;
    }
  }
  return true;
}

function countByLabel(values: Array<string | undefined>): Array<{ name: string; count: number }> {
  const map = new Map<string, number>();
  for (const raw of values) {
    const label = (raw || '').trim() || 'Unspecified';
    map.set(label, (map.get(label) || 0) + 1);
  }
  return Array.from(map.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);
}

export async function POST(req: NextRequest) {
  try {
    const actor = await getAuthenticatedUser();
    if (!actor) {
      return NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
      );
    }

    const body = (await req.json().catch(() => ({}))) as ConsolidatedRequestBody;
    const requestedCategory = (body.category || 'ALL').trim() || 'ALL';
    const datePreset: ConsolidatedDatePreset = body.datePreset || 'ALL';
    const startDate = body.startDate?.trim() || undefined;
    const endDate = body.endDate?.trim() || undefined;
    const scope = body.scope === 'selected' ? 'selected' : 'all';
    const selectedIds = Array.isArray(body.sessionIds) ? body.sessionIds.filter(Boolean) : [];
    const runAiSynthesis = body.runAiSynthesis !== false;

    const [allSessions, allCampaigns, allReports] = await Promise.all([
      getAllSessions(),
      getAllCampaigns(),
      getAllReports(),
    ]);

    // RBAC scope
    const visibleCampaigns = actor.isSuperAdmin
      ? allCampaigns
      : allCampaigns.filter((c) => c.ownerUserId === actor.id);
    const ownedSlugSet = new Set(visibleCampaigns.map((c) => c.slug.toLowerCase()));

    const visibleReports = actor.isSuperAdmin
      ? allReports
      : allReports.filter(
          (r) =>
            r.ownerUserId === actor.id ||
            ownedSlugSet.has((r.campaignSlug || '').toLowerCase())
        );

    const visibleSessions = actor.isSuperAdmin
      ? allSessions
      : allSessions.filter(
          (s) =>
            s.ownerUserId === actor.id ||
            ownedSlugSet.has((s.campaignSlug || '').toLowerCase())
        );

    const availableCategories = Array.from(
      new Set(
        visibleCampaigns
          .map((c) => c.domainCategory)
          .filter(Boolean)
      )
    ).sort();

    // Join each completed report with its session & campaign metadata
    const enrichedCompleted = visibleReports
      .map((report) => {
        const sess = visibleSessions.find((s) => s.id === report.sessionId);
        const camp = visibleCampaigns.find(
          (c) => c.slug.toLowerCase() === (report.campaignSlug || sess?.campaignSlug || '').toLowerCase()
        );
        const category = camp?.domainCategory || 'General Assessment';
        const campaignTitle = camp?.title || report.campaignSlug;
        const completedAt = sess?.completedAt || report.createdAt || sess?.createdAt || new Date().toISOString();
        const isCompleted = sess ? sess.status === 'COMPLETED' : report.overallStatus !== 'DISQUALIFIED';
        return {
          report,
          sess,
          camp,
          category,
          campaignTitle,
          completedAt,
          isCompleted,
        };
      })
      .filter((item) => item.isCompleted);

    // Filter candidate pool by Selected Category + Date Range
    const poolMatchingCategoryAndDate = enrichedCompleted
      .filter((item) => {
        if (requestedCategory !== 'ALL' && item.category !== requestedCategory) return false;
        return matchesDateFilter(item.completedAt, datePreset, startDate, endDate);
      })
      .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime());

    // Apply All vs Selected Completed Reports scope
    const selectedSet = new Set(selectedIds);
    const includedRaw =
      scope === 'selected' && selectedSet.size > 0
        ? poolMatchingCategoryAndDate.filter((item) => selectedSet.has(item.report.sessionId))
        : poolMatchingCategoryAndDate;

    // Normalize + enrich each included report
    const includedReports = await Promise.all(
      includedRaw.map(async ({ report, sess, camp, category, campaignTitle, completedAt }) => {
        const intake = report.participantIntake || sess?.participantIntake;
        const turns = await getTranscriptTurns(report.sessionId);
        const scorecards = report.questionScorecards || [];

        const turnSources =
          turns.length > 0
            ? turns.map((t) => ({
                insightCategory: t.category,
                rawInput: t.rawParticipantInput,
                digestedSummary: t.aiDigestedSummary,
                extractedEntities: Array.isArray(t.extractedEntities?.entities)
                  ? t.extractedEntities.entities
                  : [],
                pointsAwarded: t.pointsAwarded,
                maxPoints: t.maxPoints,
                scoringExplanation: t.scoringExplanation,
              }))
            : scorecards.map((sc) => ({
                insightCategory: sc.category,
                rawInput: sc.candidateAnswer || '',
                digestedSummary: sc.rubricEvaluation || sc.scoringExplanation || '',
                extractedEntities: [],
                pointsAwarded: sc.pointsAwarded,
                maxPoints: sc.maxPoints,
                scoringExplanation: sc.scoringExplanation,
              }));

        const fallbackSections = buildFallbackReportSections(turnSources);

        const insightFactors =
          report.insightFactors ||
          buildInsightFactors({
            age: intake?.age,
            country: intake?.country,
            domainCategory: category,
            gatekeeperResponses: sess?.stage1Answers || {},
            digestedTurns: turnSources,
            categoryBreakdowns: report.categoryBreakdowns || [],
            negativeIndicators: report.negativeIndicators || [],
            pointsPercentage: report.pointsPercentage ?? report.overallScore ?? 85,
          });

        const positiveIndicators =
          report.positiveIndicators && report.positiveIndicators.length > 0
            ? report.positiveIndicators.map((p) => ({
                title: coerceDisplayText(p.indicator) || 'Verified Strength',
                evidence: coerceDisplayText(p.evidence),
                category: coerceDisplayText(p.category) || 'General',
              }))
            : fallbackSections.positiveIndicators;

        const negativeIndicators =
          report.negativeIndicators && report.negativeIndicators.length > 0
            ? report.negativeIndicators.map((n) => ({
                title: coerceDisplayText(n.indicator) || 'Identified Gap',
                detail: coerceDisplayText(n.evidence),
                severity: n.riskLevel === 'HIGH' ? 'HIGH' : 'MODERATE',
              }))
            : fallbackSections.negativeIndicators;

        const categoryBreakdowns =
          report.categoryBreakdowns && report.categoryBreakdowns.length > 0
            ? report.categoryBreakdowns.map((c) => ({
                category: coerceDisplayText(c.category) || 'General',
                score: Number(c.score) || 0,
                narrative: coerceDisplayText(c.digestedSummary),
                entities: coerceStringList(
                  Array.isArray(c.extractedEntities?.metrics)
                    ? c.extractedEntities.metrics
                    : Object.values(c.extractedEntities || {}).flat()
                ),
              }))
            : fallbackSections.categoryInsights.map((c) => ({
                category: c.category,
                score: c.score,
                narrative: c.digested_narrative,
                entities: c.key_entities_and_metrics,
              }));

        const hidePii = intake?.hidePiiRequested !== false;
        const displayName =
          hidePii && !actor.isSuperAdmin
            ? `Participant #${report.sessionId}`
            : coerceDisplayText(report.candidateName) ||
              sess?.participantName ||
              intake?.displayName ||
              `Participant #${report.sessionId}`;

        return {
          sessionId: report.sessionId,
          campaignSlug: report.campaignSlug,
          campaignTitle,
          category,
          completedAt,
          candidateName: displayName,
          modality: sess?.modality || 'voice',
          overallScore: Number(report.overallScore) || 0,
          pointsPercentage: Number(report.pointsPercentage ?? report.overallScore) || 0,
          totalPointsEarned: report.totalPointsEarned ?? 0,
          totalPointsPossible: report.totalPointsPossible ?? 100,
          verdictStatus: coerceDisplayText(report.overallStatus) || 'QUALIFIED',
          verified: Boolean(report.adminVerification?.verified),
          modelUsed: report.modelUsed || camp?.assignedModelId || 'Platform AI',
          executiveSummary: coerceDisplayText(report.executiveSynthesis),
          insightFactors,
          positiveIndicators,
          negativeIndicators,
          categoryBreakdowns,
        };
      })
    );

    const candidatePool = poolMatchingCategoryAndDate.map((item) => ({
      sessionId: item.report.sessionId,
      candidateName:
        coerceDisplayText(item.report.candidateName) ||
        item.sess?.participantName ||
        'Participant',
      campaignTitle: item.campaignTitle,
      category: item.category,
      completedAt: item.completedAt,
      overallScore: Number(item.report.overallScore) || 0,
      pointsPercentage: Number(item.report.pointsPercentage ?? item.report.overallScore) || 0,
      verified: Boolean(item.report.adminVerification?.verified),
    }));

    if (includedReports.length === 0) {
      return NextResponse.json({
        success: true,
        empty: true,
        filters: {
          category: requestedCategory,
          datePreset,
          startDate: startDate || null,
          endDate: endDate || null,
          scope,
          selectedIds,
        },
        availableCategories,
        candidatePool,
        includedCount: 0,
      });
    }

    // Aggregate numeric KPIs
    const count = includedReports.length;
    const scores = includedReports.map((r) => r.overallScore);
    const pcts = includedReports.map((r) => r.pointsPercentage);
    const avgOverallScore = Math.round(scores.reduce((a, b) => a + b, 0) / count);
    const avgPointsPercentage = Math.round(pcts.reduce((a, b) => a + b, 0) / count);
    const minScore = Math.min(...scores);
    const maxScore = Math.max(...scores);
    const verifiedCount = includedReports.filter((r) => r.verified).length;
    const voiceCount = includedReports.filter((r) => r.modality === 'voice').length;
    const textCount = count - voiceCount;

    const avgExpectationAlignment = Math.round(
      includedReports.reduce((s, r) => s + r.insightFactors.expectationAlignmentScore, 0) / count
    );
    const avgCompetitiveEdge = Math.round(
      includedReports.reduce((s, r) => s + r.insightFactors.competitiveEdgeScore, 0) / count
    );
    const avgDevelopmentGrowth = Math.round(
      includedReports.reduce((s, r) => s + r.insightFactors.developmentGrowthScore, 0) / count
    );

    // Aggregate Pillar / Category averages
    const pillarMap = new Map<
      string,
      { totalScore: number; count: number; narratives: string[]; entities: Set<string> }
    >();
    for (const r of includedReports) {
      for (const cb of r.categoryBreakdowns) {
        const entry = pillarMap.get(cb.category) || {
          totalScore: 0,
          count: 0,
          narratives: [],
          entities: new Set<string>(),
        };
        entry.totalScore += cb.score;
        entry.count += 1;
        if (cb.narrative) entry.narratives.push(`${r.sessionId}: ${cb.narrative}`);
        cb.entities.forEach((e) => entry.entities.add(e));
        pillarMap.set(cb.category, entry);
      }
    }

    const categoryAverages = Array.from(pillarMap.entries()).map(([category, agg]) => ({
      category,
      avgScore: Math.round(agg.totalScore / Math.max(agg.count, 1)),
      reportCount: agg.count,
      sampleNarratives: agg.narratives.slice(0, 3),
      keyEntities: Array.from(agg.entities).slice(0, 8),
    }));

    // Aggregate Positive Themes & Priority Gaps
    const posMap = new Map<
      string,
      { title: string; count: number; categories: Set<string>; sampleEvidence: string }
    >();
    for (const r of includedReports) {
      for (const p of r.positiveIndicators) {
        const key = p.title.trim().toLowerCase();
        if (!key) continue;
        const curr = posMap.get(key) || {
          title: p.title,
          count: 0,
          categories: new Set<string>(),
          sampleEvidence: p.evidence,
        };
        curr.count += 1;
        if (p.category) curr.categories.add(p.category);
        if (!curr.sampleEvidence && p.evidence) curr.sampleEvidence = p.evidence;
        posMap.set(key, curr);
      }
    }
    const topPositiveSignals = Array.from(posMap.values())
      .map((item) => ({
        title: item.title,
        count: item.count,
        categories: Array.from(item.categories),
        sampleEvidence: item.sampleEvidence,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    const gapMap = new Map<
      string,
      { title: string; count: number; severity: string; sampleDetail: string }
    >();
    for (const r of includedReports) {
      for (const n of r.negativeIndicators) {
        const key = n.title.trim().toLowerCase();
        if (!key) continue;
        const curr = gapMap.get(key) || {
          title: n.title,
          count: 0,
          severity: n.severity || 'MODERATE',
          sampleDetail: n.detail,
        };
        curr.count += 1;
        if (n.severity === 'HIGH') curr.severity = 'HIGH';
        if (!curr.sampleDetail && n.detail) curr.sampleDetail = n.detail;
        gapMap.set(key, curr);
      }
      for (const gapStr of r.insightFactors.identifiedGaps || []) {
        const cleanGap = gapStr.trim();
        if (!cleanGap || cleanGap.startsWith('No critical blockers')) continue;
        const key = cleanGap.toLowerCase();
        const curr = gapMap.get(key) || {
          title: cleanGap,
          count: 0,
          severity: 'MODERATE',
          sampleDetail: cleanGap,
        };
        curr.count += 1;
        gapMap.set(key, curr);
      }
    }
    const topIdentifiedGaps = Array.from(gapMap.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    const cohortDistributions = {
      ageCohorts: countByLabel(includedReports.map((r) => r.insightFactors.ageCohort.split(' (')[0])),
      marketRegions: countByLabel(includedReports.map((r) => r.insightFactors.marketRegion)),
      marketSegments: countByLabel(includedReports.map((r) => r.insightFactors.marketSegment)),
      adoptionStatuses: countByLabel(includedReports.map((r) => r.insightFactors.adoptionStatus)),
      verdictDistribution: countByLabel(includedReports.map((r) => r.verdictStatus.replace(/_/g, ' '))),
    };

    const avgMultiFactor = Math.round(
      (avgExpectationAlignment + avgCompetitiveEdge + avgDevelopmentGrowth) / 3
    );
    const consensusVerdict =
      avgMultiFactor >= 82
        ? 'HIGH-ALIGNMENT GROWTH READY'
        : avgMultiFactor >= 65
        ? 'SELECTIVE ADOPTION / TARGETED FINE-TUNING NEEDED'
        : 'CRITICAL EXPECTATION & GAP REMEDIATION REQUIRED';

    const consolidatedFactors = buildInsightFactors({
      domainCategory: requestedCategory === 'ALL' ? 'Cross-Category Portfolio' : requestedCategory,
      pointsPercentage: avgPointsPercentage,
      aiFactors: {
        age_cohort:
          cohortDistributions.ageCohorts[0]?.name
            ? `Primary: ${cohortDistributions.ageCohorts[0].name} (${cohortDistributions.ageCohorts.length} cohort group(s))`
            : 'Multi-Cohort Sample',
        age_cohort_summary: `Aggregated across ${count} completed report(s) spanning ${cohortDistributions.ageCohorts.map((c) => `${c.name} (${c.count})`).join(', ')}.`,
        market_region: cohortDistributions.marketRegions.map((m) => m.name).slice(0, 3).join(', '),
        market_segment:
          requestedCategory === 'ALL'
            ? cohortDistributions.marketSegments.map((m) => m.name).slice(0, 3).join(', ')
            : requestedCategory,
        respondent_view: countByLabel(includedReports.map((r) => r.insightFactors.respondentView))
          .slice(0, 2)
          .map((v) => `${v.name} (${v.count})`)
          .join(', '),
        adoption_status: cohortDistributions.adoptionStatuses[0]?.name || 'Mixed Adoption',
        expectation_alignment_score: avgExpectationAlignment,
        competitive_edge_score: avgCompetitiveEdge,
        development_growth_score: avgDevelopmentGrowth,
        identified_gaps: topIdentifiedGaps.slice(0, 6).map((g) => `${g.title} (${g.count}/${count})`),
        strategic_status_label: consensusVerdict,
      },
    });

    // Optional AI Executive Synthesis across the selected cohort
    let aiSynthesisSummary = '';
    let keyThemes: string[] = [];
    let aiOptions: any[] = [];
    let aiRoadmap: any[] = [];
    let synthesisModelUsed = 'Deterministic Multi-Report Aggregator';

    if (runAiSynthesis) {
      const digestPrompt = `
Category Scope: ${requestedCategory}
Date Filter: ${datePreset}${startDate || endDate ? ` (${startDate || 'start'} to ${endDate || 'now'})` : ''}
Completed Reports Included: ${count}
Average AI Fit Score: ${avgOverallScore}/100 (Range ${minScore}–${maxScore})
Average Rubric Score: ${avgPointsPercentage}%
Multi-Factor Cohort Averages: Expectation=${avgExpectationAlignment}/100, Competitive Edge=${avgCompetitiveEdge}/100, Development Growth=${avgDevelopmentGrowth}/100

Category Averages:
${categoryAverages.map((c) => `- ${c.category}: ${c.avgScore}/100 (${c.reportCount} reports)`).join('\n')}

Top Recurring Gaps:
${topIdentifiedGaps.slice(0, 6).map((g) => `- ${g.title} (mentioned ${g.count}x, severity ${g.severity})`).join('\n')}

Individual Report Summaries:
${includedReports
  .slice(0, 12)
  .map(
    (r) =>
      `[${r.sessionId} | ${r.candidateName} | ${r.overallScore}/100 | ${r.insightFactors.adoptionStatus}]: ${r.executiveSummary.slice(0, 400)}`
  )
  .join('\n\n')}
`;

      const sysPrompt = `You are an Executive Portfolio & Product Strategy Analyst consolidating ${count} completed screening/survey reports into one unified leadership dashboard brief.
Return valid JSON with exact keys:
1. "executive_summary": a single plain text string synthesizing consensus findings, score dispersion, adoption blockers, and high-ROI fine-tuning priorities across all ${count} reports.
2. "key_themes": array of 3-6 concise cross-report theme strings.
3. "strategic_options": array of 3 strategic decision options (Option A Recommended, Option B Conditional, Option C Alternative) with "option_label", "fit_tag", "priority", "timeline", "owner", "trade_offs", "expected_outcome_kpi", "rationale", "recommended_actions" (string[]), and "dimension_impacts" ([{ "dimension", "current_value", "target_value", "segment_focus" }]).
4. "progressive_roadmap": array of 3 horizons with "phase", "timeframe", "owner", "focus_dimensions", "target_kpi", and "objectives" (string[]).`;

      const aiRes = await callConfiguredAI(digestPrompt, sysPrompt, undefined, undefined, actor.id);
      if (aiRes?.text) {
        synthesisModelUsed = `${aiRes.modelUsed} (${aiRes.provider})`;
        try {
          const cleaned = aiRes.text.replace(/```json/gi, '').replace(/```/g, '').trim();
          const parsed = JSON.parse(cleaned);
          aiSynthesisSummary = coerceDisplayText(parsed.executive_summary);
          keyThemes = coerceStringList(parsed.key_themes);
          if (Array.isArray(parsed.strategic_options)) aiOptions = parsed.strategic_options;
          if (Array.isArray(parsed.progressive_roadmap)) aiRoadmap = parsed.progressive_roadmap;
        } catch (err) {
          console.warn('Could not parse consolidated AI synthesis JSON:', err);
        }
      }
    }

    if (!aiSynthesisSummary) {
      const topCat = [...categoryAverages].sort((a, b) => b.avgScore - a.avgScore)[0];
      const lowCat = [...categoryAverages].sort((a, b) => a.avgScore - b.avgScore)[0];
      aiSynthesisSummary = `Consolidated analysis across ${count} completed report(s) in "${
        requestedCategory === 'ALL' ? 'All Domain Categories' : requestedCategory
      }" yields an average AI Fit Score of ${avgOverallScore}/100 (range ${minScore}–${maxScore}) and ${avgPointsPercentage}% rubric attainment. ${
        topCat ? `Strongest pillar performance appears in ${topCat.category} (${topCat.avgScore}/100 avg). ` : ''
      }${
        lowCat && lowCat.category !== topCat?.category
          ? `Highest improvement leverage lies in ${lowCat.category} (${lowCat.avgScore}/100 avg). `
          : ''
      }${
        topIdentifiedGaps[0]
          ? `Most frequently surfaced gap: "${topIdentifiedGaps[0].title}" (${topIdentifiedGaps[0].count}/${count} report(s)).`
          : ''
      }`;
    }

    if (keyThemes.length === 0) {
      keyThemes = [
        `Cohort Score Spread: ${minScore}–${maxScore}/100 across ${count} completed evaluation(s)`,
        ...topPositiveSignals.slice(0, 2).map((p) => `Recurring Strength (${p.count}x): ${p.title}`),
        ...topIdentifiedGaps.slice(0, 2).map((g) => `Priority Gap (${g.count}x): ${g.title}`),
      ];
    }

    const { strategicOptions, progressiveRoadmap } = buildDynamicRecommendationsAndRoadmap({
      campaignTitle:
        requestedCategory === 'ALL'
          ? 'Consolidated Multi-Category Portfolio'
          : `${requestedCategory} (Consolidated)`,
      domainCategory: requestedCategory === 'ALL' ? 'Customer Product Strategy' : requestedCategory,
      insightFactors: consolidatedFactors,
      pointsPercentage: avgPointsPercentage,
      aiOptions,
      aiRoadmap,
    });

    return NextResponse.json({
      success: true,
      empty: false,
      generatedAt: new Date().toISOString(),
      synthesisModelUsed,
      filters: {
        category: requestedCategory,
        datePreset,
        startDate: startDate || null,
        endDate: endDate || null,
        scope,
        selectedIds: includedReports.map((r) => r.sessionId),
      },
      availableCategories,
      candidatePool,
      summaryMetrics: {
        reportCount: count,
        avgOverallScore,
        avgPointsPercentage,
        minScore,
        maxScore,
        verifiedCount,
        voiceCount,
        textCount,
        avgExpectationAlignment,
        avgCompetitiveEdge,
        avgDevelopmentGrowth,
        consensusVerdict,
      },
      categoryAverages,
      cohortDistributions,
      topPositiveSignals,
      topIdentifiedGaps,
      consolidatedInsights: {
        executiveSummary: aiSynthesisSummary,
        keyThemes,
        insightFactors: consolidatedFactors,
        strategicOptions,
        progressiveRoadmap,
      },
      participantComparison: includedReports.map((r) => ({
        sessionId: r.sessionId,
        candidateName: r.candidateName,
        campaignTitle: r.campaignTitle,
        category: r.category,
        completedAt: r.completedAt,
        modality: r.modality,
        overallScore: r.overallScore,
        pointsPercentage: r.pointsPercentage,
        verdictStatus: r.verdictStatus,
        verified: r.verified,
        ageCohort: r.insightFactors.ageCohort,
        marketRegion: r.insightFactors.marketRegion,
        adoptionStatus: r.insightFactors.adoptionStatus,
        expectationAlignmentScore: r.insightFactors.expectationAlignmentScore,
        competitiveEdgeScore: r.insightFactors.competitiveEdgeScore,
        developmentGrowthScore: r.insightFactors.developmentGrowthScore,
        executiveSummary: r.executiveSummary,
      })),
    });
  } catch (error: any) {
    console.error('Error in POST /api/reports/consolidated:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to generate consolidated report' },
      { status: 500 }
    );
  }
}
