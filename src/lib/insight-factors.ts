import {
  RecommendationDimensionImpact,
  ReportInsightFactors,
  RoadmapMilestone,
} from "@/types";

export interface InsightFactorInput {
  age?: number | string;
  country?: string;
  domainCategory?: string;
  gatekeeperResponses?: Record<string, unknown>;
  digestedTurns?: Array<{
    questionId?: string;
    insightCategory?: string;
    digestedSummary?: string;
    rawInput?: string;
    pointsAwarded?: number;
    maxPoints?: number;
    matchedNegativeSignals?: string[];
    extractedEntities?: string[];
  }>;
  categoryBreakdowns?: Array<{
    category: string;
    score: number;
    digestedSummary?: string;
  }>;
  negativeIndicators?: Array<{
    category?: string;
    indicator: string;
    evidence?: string;
  }>;
  pointsPercentage?: number;
  aiFactors?: Partial<Record<string, any>>;
}

export function computeAgeCohort(ageRaw?: number | string): {
  cohort: string;
  summary: string;
} {
  if (ageRaw === undefined || ageRaw === null || String(ageRaw).trim() === "") {
    return {
      cohort: "Unspecified Age Cohort",
      summary: "Respondent age was not supplied; treat insight weighting as cross-generational baseline.",
    };
  }

  const parsed = Number(String(ageRaw).replace(/[^\d.]/g, ""));
  if (Number.isNaN(parsed) || parsed <= 0) {
    const cleanStr = String(ageRaw).trim();
    return {
      cohort: cleanStr,
      summary: `Captured demographic bracket (${cleanStr}) used for segment expectation benchmarking.`,
    };
  }

  if (parsed < 25) {
    return {
      cohort: "18–24 (Gen Z / Early-Career Digital Native)",
      summary:
        "Digital-first buyer/user profile prioritizing self-serve onboarding speed, mobile UX polish, and transparent pricing.",
    };
  }
  if (parsed <= 34) {
    return {
      cohort: "25–34 (Early-Growth Decision Influencer)",
      summary:
        "Workflow-efficiency and automation-oriented cohort balancing modern UX expectations with measurable day-to-day time savings.",
    };
  }
  if (parsed <= 44) {
    return {
      cohort: "35–44 (Mid-Career Manager / Operational Buyer)",
      summary:
        "ROI-driven operator focused on team adoption, integration reliability, competitive feature parity, and service SLA accountability.",
    };
  }
  if (parsed <= 54) {
    return {
      cohort: "45–54 (Executive / Strategic Budget Owner)",
      summary:
        "Strategic stakeholder weighing enterprise scalability, competitive differentiation, governance trust, and multi-year partner growth.",
    };
  }
  return {
    cohort: "55+ (Senior Decision-Maker / Institutional Stakeholder)",
    summary:
      "Risk-calibrated leadership cohort prioritizing dependability, consultative service quality, vendor longevity, and clear business outcomes.",
  };
}

function clampScore(value: any, fallback: number): number {
  const n = Number(value);
  if (Number.isNaN(n)) return Math.max(0, Math.min(100, Math.round(fallback)));
  return Math.max(0, Math.min(100, Math.round(n)));
}

function pickCategoryScore(
  keywords: string[],
  digestedTurns: InsightFactorInput["digestedTurns"] = [],
  categoryBreakdowns: InsightFactorInput["categoryBreakdowns"] = [],
  fallback: number
): number {
  const matchingTurns = digestedTurns.filter((t) => {
    const cat = (t.insightCategory || "").toLowerCase();
    const qid = (t.questionId || "").toLowerCase();
    return keywords.some((kw) => cat.includes(kw) || qid.includes(kw));
  });

  if (matchingTurns.length > 0) {
    const earned = matchingTurns.reduce((acc, t) => acc + (t.pointsAwarded ?? 0), 0);
    const max = matchingTurns.reduce((acc, t) => acc + (t.maxPoints || 20), 0);
    if (max > 0) return Math.round((earned / max) * 100);
  }

  const matchingCats = categoryBreakdowns.filter((c) => {
    const cat = (c.category || "").toLowerCase();
    return keywords.some((kw) => cat.includes(kw));
  });

  if (matchingCats.length > 0) {
    const avg = matchingCats.reduce((acc, c) => acc + (c.score || 0), 0) / matchingCats.length;
    return Math.round(avg);
  }

  return Math.round(fallback);
}

function firstNonEmpty(...values: Array<unknown>): string {
  for (const val of values) {
    if (Array.isArray(val) && val.length > 0) {
      return val.map(coerceDisplayText).filter(Boolean).join(", ");
    }
    if (typeof val === "string" && val.trim().length > 0) {
      return val.trim();
    }
    if (typeof val === "number" && !Number.isNaN(val)) {
      return String(val);
    }
  }
  return "";
}

/**
 * Safely converts arbitrary LLM JSON values (strings, { headline, key_findings }, arrays, or nested objects)
 * into clean readable text so React never crashes with Minified React Error #31.
 */
export function coerceDisplayText(val: unknown): string {
  if (val === null || val === undefined) return "";
  if (typeof val === "string") return val.trim();
  if (typeof val === "number" || typeof val === "boolean") return String(val);
  if (Array.isArray(val)) {
    return val.map((item) => coerceDisplayText(item)).filter(Boolean).join("\n• ");
  }
  if (typeof val === "object") {
    const obj = val as Record<string, unknown>;
    const headline =
      typeof obj.headline === "string"
        ? obj.headline.trim()
        : typeof obj.summary === "string"
        ? obj.summary.trim()
        : typeof obj.overview === "string"
        ? obj.overview.trim()
        : typeof obj.text === "string"
        ? obj.text.trim()
        : typeof obj.title === "string"
        ? obj.title.trim()
        : "";
    const findingsRaw = obj.key_findings || obj.findings || obj.bullets || obj.points;
    const findings = Array.isArray(findingsRaw)
      ? findingsRaw.map((f) => coerceDisplayText(f)).filter(Boolean)
      : [];

    if (headline || findings.length > 0) {
      const parts: string[] = [];
      if (headline) parts.push(headline);
      if (findings.length > 0) {
        parts.push(findings.map((f) => `• ${f}`).join("\n"));
      }
      return parts.join("\n\n");
    }

    const entries = Object.entries(obj)
      .map(([k, v]) => {
        const txt = coerceDisplayText(v);
        return txt ? `${k.replace(/_/g, " ")}: ${txt}` : "";
      })
      .filter(Boolean);
    return entries.join(" | ");
  }
  return String(val);
}

export function coerceStringList(val: unknown): string[] {
  if (!Array.isArray(val)) {
    const single = coerceDisplayText(val);
    return single ? [single] : [];
  }
  return val.map((item) => coerceDisplayText(item)).filter(Boolean);
}

export function detectUncorroboratedNumericClaims(text: string): string[] {
  if (!text) return [];
  const matches = text.match(
    /(?:\$|€|£)?\d+(?:[.,]\d+)?\s*(?:%|percent|x|million|billion|k\b|hours?|days?|weeks?|months?)/gi
  );
  if (!matches) return [];
  return Array.from(new Set(matches.map((m) => m.trim()))).slice(0, 6);
}

export function buildInsightFactors(input: InsightFactorInput): ReportInsightFactors {
  const {
    age,
    country,
    domainCategory = "",
    gatekeeperResponses = {},
    digestedTurns = [],
    categoryBreakdowns = [],
    negativeIndicators = [],
    pointsPercentage = 80,
    aiFactors = {},
  } = input;

  const isEmploymentDomain = /talent|recruit|hiring|leadership|candidate/i.test(domainCategory);
  const { cohort, summary: defaultAgeSummary } = isEmploymentDomain
    ? {
        cohort: "Protected-Class Excluded (Blind Evaluation)",
        summary:
          "Age and demographic profiling are intentionally excluded from talent & leadership evaluations to support non-discrimination and GDPR/EEOC compliance.",
      }
    : computeAgeCohort(age);

  const respondentView = firstNonEmpty(
    aiFactors.respondent_view,
    aiFactors.respondentView,
    gatekeeperResponses.gk_respondent_view,
    gatekeeperResponses.gk_role,
    gatekeeperResponses.respondent_view,
    isEmploymentDomain ? "Self-Reporting Candidate (Unverified Assertions)" : "Participant / Business Stakeholder"
  );

  const marketSegment = firstNonEmpty(
    aiFactors.market_segment,
    aiFactors.marketSegment,
    gatekeeperResponses.gk_market_segment,
    gatekeeperResponses.market_segment,
    gatekeeperResponses.sector,
    domainCategory || "Cross-Industry Market"
  );

  const marketRegion = firstNonEmpty(
    aiFactors.market_region,
    aiFactors.marketRegion,
    country,
    gatekeeperResponses.region_eligibility,
    "Global / Unspecified Market"
  );

  const adoptionStatus = firstNonEmpty(
    aiFactors.adoption_status,
    aiFactors.adoptionStatus,
    gatekeeperResponses.gk_adoption_status,
    gatekeeperResponses.adoption_status,
    gatekeeperResponses.gk_tenure,
    pointsPercentage >= 85
      ? "Strong Rubric Alignment (Pending Verification)"
      : pointsPercentage >= 65
      ? "Partial / Conditional Alignment"
      : "At-Risk / Early Exploration"
  );

  const uncorroboratedPenalty = digestedTurns.some(
    (t) => detectUncorroboratedNumericClaims(t.rawInput || "").length > 0
  )
    ? 5
    : 0;

  const expectationAlignmentScore = clampScore(
    aiFactors.expectation_alignment_score ?? aiFactors.expectationAlignmentScore,
    pickCategoryScore(
      ["expectation", "customer", "value", "empathize", "product", "vision", "alignment"],
      digestedTurns,
      categoryBreakdowns,
      Math.max(45, pointsPercentage - 3)
    )
  );

  const competitiveEdgeScore = clampScore(
    aiFactors.competitive_edge_score ?? aiFactors.competitiveEdgeScore,
    pickCategoryScore(
      ["competitive", "competition", "edge", "differentiation", "roi", "execution", "governance"],
      digestedTurns,
      categoryBreakdowns,
      Math.max(45, pointsPercentage - 6 - uncorroboratedPenalty)
    )
  );

  const developmentGrowthScore = clampScore(
    aiFactors.development_growth_score ?? aiFactors.developmentGrowthScore,
    pickCategoryScore(
      ["growth", "development", "expansion", "roadmap", "outlook", "ideation", "quality", "operating"],
      digestedTurns,
      categoryBreakdowns,
      Math.max(45, pointsPercentage - 2)
    )
  );

  const compTurnSummary = digestedTurns.find((t) => {
    const c = (t.insightCategory || "").toLowerCase();
    return c.includes("competitive") || c.includes("competition") || c.includes("differentiation");
  })?.digestedSummary;

  const growthTurnSummary = digestedTurns.find((t) => {
    const c = (t.insightCategory || "").toLowerCase();
    return c.includes("growth") || c.includes("development") || c.includes("roadmap") || c.includes("outlook");
  })?.digestedSummary;

  const competitiveEdgeSummary = firstNonEmpty(
    aiFactors.competitive_edge_summary,
    aiFactors.competitiveEdgeSummary,
    compTurnSummary,
    competitiveEdgeScore >= 80
      ? "Clear perceived differentiation vs. market alternatives across core value and workflow efficiency."
      : competitiveEdgeScore >= 60
      ? "Moderate competitive differentiation; targeted improvements needed where rivals compete aggressively."
      : "Competitive parity risk detected; urgent differentiation required on features, pricing, or service trust."
  );

  const growthPriorities = Array.isArray(gatekeeperResponses.gk_growth_focus)
    ? `Focused on: ${(gatekeeperResponses.gk_growth_focus as string[]).join(", ")}.`
    : "";

  const developmentGrowthSummary = firstNonEmpty(
    aiFactors.development_growth_summary,
    aiFactors.developmentGrowthSummary,
    growthTurnSummary,
    growthPriorities,
    developmentGrowthScore >= 80
      ? "High-conviction expansion & product development runway backed by clear customer growth catalysts."
      : "Growth trajectory depends on resolving onboarding friction and prioritizing customer-requested capabilities."
  );

  const aiGapList = Array.isArray(aiFactors.identified_gaps)
    ? aiFactors.identified_gaps.map(String).filter(Boolean)
    : Array.isArray(aiFactors.identifiedGaps)
    ? aiFactors.identifiedGaps.map(String).filter(Boolean)
    : [];

  const turnGapSignals = digestedTurns.flatMap((t) => t.matchedNegativeSignals || []);
  const reportGapItems = negativeIndicators.map((n) =>
    n.evidence ? `${n.indicator}: ${n.evidence}` : n.indicator
  );

  const lowScoringTurnGaps = digestedTurns
    .filter((t) => {
      const max = t.maxPoints || 20;
      const pts = t.pointsAwarded ?? max;
      return pts < max * 0.7;
    })
    .map((t) => `Gap in ${t.insightCategory || "Key Pillar"} (${t.pointsAwarded ?? 0}/${t.maxPoints || 20} pts)`);

  const identifiedGaps = Array.from(
    new Set([...aiGapList, ...reportGapItems, ...turnGapSignals, ...lowScoringTurnGaps])
  )
    .filter((g) => g.trim().length > 0)
    .slice(0, 6);

  if (identifiedGaps.length === 0) {
    identifiedGaps.push("No critical blockers surfaced; monitor ongoing service expectations & rival parity.");
  }

  const avgStrategic = Math.round(
    (expectationAlignmentScore + competitiveEdgeScore + developmentGrowthScore) / 3
  );

  const strategicStatusLabel = firstNonEmpty(
    aiFactors.strategic_status_label,
    aiFactors.strategicStatusLabel,
    avgStrategic >= 82
      ? "High-Alignment Growth Ready"
      : avgStrategic >= 65
      ? "Selective Adoption / Gap Remediation Needed"
      : "Critical Expectation & Competitive Gap"
  );

  return {
    ageCohort: firstNonEmpty(aiFactors.age_cohort, aiFactors.ageCohort, cohort),
    ageCohortSummary: firstNonEmpty(aiFactors.age_cohort_summary, aiFactors.ageCohortSummary, defaultAgeSummary),
    marketRegion,
    marketSegment,
    respondentView,
    adoptionStatus,
    expectationAlignmentScore,
    competitiveEdgeScore,
    competitiveEdgeSummary,
    developmentGrowthScore,
    developmentGrowthSummary,
    identifiedGaps,
    strategicStatusLabel,
  };
}

export interface RichStrategicOption {
  option_label: string;
  fit_tag: string;
  priority: string;
  timeline: string;
  owner: string;
  trade_offs: string;
  expected_outcome_kpi: string;
  dimension_impacts: RecommendationDimensionImpact[];
  rationale: string;
  recommended_actions: string[];
}

export interface RichRoadmapPhase extends RoadmapMilestone {
  owner: string;
  focus_dimensions: string[];
  target_kpi: string;
}

export function buildDynamicRecommendationsAndRoadmap(params: {
  campaignTitle: string;
  domainCategory?: string;
  insightFactors: ReportInsightFactors;
  pointsPercentage: number;
  aiOptions?: any[];
  aiRoadmap?: any[];
}): {
  strategicOptions: RichStrategicOption[];
  progressiveRoadmap: RichRoadmapPhase[];
} {
  const {
    campaignTitle,
    domainCategory = "",
    insightFactors,
    pointsPercentage,
    aiOptions = [],
    aiRoadmap = [],
  } = params;

  const domainLower = `${domainCategory} ${campaignTitle}`.toLowerCase();
  const isMarketOrProduct =
    domainLower.includes("market") ||
    domainLower.includes("customer") ||
    domainLower.includes("product") ||
    domainLower.includes("design") ||
    domainLower.includes("competitive") ||
    domainLower.includes("strategy") ||
    domainLower.includes("survey");

  const expTarget = Math.min(98, Math.max(85, insightFactors.expectationAlignmentScore + 14));
  const edgeTarget = Math.min(98, Math.max(85, insightFactors.competitiveEdgeScore + 15));
  const growthTarget = Math.min(98, Math.max(86, insightFactors.developmentGrowthScore + 14));
  const topGap = insightFactors.identifiedGaps[0] || "Expectation & adoption friction";
  const segmentCtx = `${insightFactors.ageCohort.split(" (")[0]} • ${insightFactors.marketRegion} (${insightFactors.marketSegment})`;

  const defaultOptions: RichStrategicOption[] = isMarketOrProduct
    ? [
        {
          option_label: "Option A (Recommended): Prioritize Customer Expectation & Adoption Gap Closure",
          fit_tag: pointsPercentage >= 75 ? "High Fit • Immediate Lift" : "Critical Stabilization",
          priority: "P0 - Immediate (Quick Win)",
          timeline: "Days 1–30 (Weeks 1–4)",
          owner: "Product & Customer Success Lead",
          trade_offs: "Prioritizes onboarding/service fixes ahead of net-new experimental features.",
          expected_outcome_kpi: `Lift Expectation Alignment from ${insightFactors.expectationAlignmentScore}% to ${expTarget}% & accelerate "${insightFactors.adoptionStatus}"`,
          dimension_impacts: [
            {
              dimension: "Customer Expectation",
              currentValue: `${insightFactors.expectationAlignmentScore}/100`,
              targetValue: `${expTarget}/100 (+${expTarget - insightFactors.expectationAlignmentScore} pts)`,
              segmentFocus: insightFactors.respondentView,
            },
            {
              dimension: "Adoption Status",
              currentValue: insightFactors.adoptionStatus,
              targetValue: "Full Production Advocacy",
              segmentFocus: segmentCtx,
            },
          ],
          rationale: `Directly resolves "${topGap}" raised under the ${insightFactors.respondentView} lens for ${segmentCtx}.`,
          recommended_actions: [
            `Deploy targeted fix for ${topGap} within Sprint 1–2`,
            `Tailor onboarding & SLA playbooks for ${insightFactors.ageCohort.split(" (")[0]} buyers in ${insightFactors.marketRegion}`,
            "Measure weekly customer expectation check-ins at Day 14 and Day 30",
          ],
        },
        {
          option_label: "Option B: Competitive Differentiation & Value-Messaging Sprint",
          fit_tag: "Competitive Edge",
          priority: "P1 - High Impact",
          timeline: "Days 30–90 (Quarter 1)",
          owner: "Product Marketing & GTM Lead",
          trade_offs: "Requires cross-team enablement and competitive teardown benchmarking.",
          expected_outcome_kpi: `Increase Competitive Edge from ${insightFactors.competitiveEdgeScore}% to ${edgeTarget}% in ${insightFactors.marketSegment}`,
          dimension_impacts: [
            {
              dimension: "Competitive Edge",
              currentValue: `${insightFactors.competitiveEdgeScore}/100`,
              targetValue: `${edgeTarget}/100 (+${edgeTarget - insightFactors.competitiveEdgeScore} pts)`,
              segmentFocus: insightFactors.marketSegment,
            },
            {
              dimension: "Market & Pricing Fit",
              currentValue: insightFactors.marketRegion,
              targetValue: "Differentiated Tier 1",
              segmentFocus: insightFactors.ageCohort.split(" (")[0],
            },
          ],
          rationale: `${insightFactors.competitiveEdgeSummary} Sharpening workflow differentiation protects renewals against rivals.`,
          recommended_actions: [
            `Publish rival battlecards tailored to ${insightFactors.marketSegment} decision criteria`,
            "Quantify ROI time-savings vs. competitor workflows in sales/adoption decks",
            "Introduce rapid trial-to-production migration concierge",
          ],
        },
        {
          option_label: "Option C: Segment Expansion & Long-Horizon Development Growth Track",
          fit_tag: "Growth & Expansion",
          priority: "P2 - Strategic Growth",
          timeline: "Months 3–6 (Quarters 2–3)",
          owner: "VP Product & Strategic Partnerships",
          trade_offs: "Longer payback window; depends on sustaining >=80% core adoption health first.",
          expected_outcome_kpi: `Expand Development Growth Index from ${insightFactors.developmentGrowthScore}% to ${growthTarget}%`,
          dimension_impacts: [
            {
              dimension: "Development Growth",
              currentValue: `${insightFactors.developmentGrowthScore}/100`,
              targetValue: `${growthTarget}/100 (+${growthTarget - insightFactors.developmentGrowthScore} pts)`,
              segmentFocus: segmentCtx,
            },
            {
              dimension: "Cohort Expansion",
              currentValue: insightFactors.ageCohort.split(" (")[0],
              targetValue: "Multi-Cohort Scale",
              segmentFocus: insightFactors.marketRegion,
            },
          ],
          rationale: `${insightFactors.developmentGrowthSummary} Builds durable multi-quarter expansion revenue across underserved age/market segments.`,
          recommended_actions: [
            `Fund highest-ROI product capabilities requested in ${insightFactors.marketSegment}`,
            `Launch localized expansion campaign in ${insightFactors.marketRegion}`,
            "Re-run quarterly diagnostic survey to track expectation & gap closure delta",
          ],
        },
      ]
    : [
        {
          option_label: `Option A (Recommended): Fast-Track Execution & Gap Verification`,
          fit_tag: pointsPercentage >= 75 ? "High Fit" : "Conditional Fit",
          priority: "P0 - Immediate",
          timeline: "Days 1–14 (Weeks 1–2)",
          owner: "Assessment & Executive Panel",
          trade_offs: "Fast-tracks decision cadence while targeting only verified risk/gap probes.",
          expected_outcome_kpi: `Verify >=85% alignment across core pillars (Current: ${pointsPercentage}%)`,
          dimension_impacts: [
            {
              dimension: "Core Readiness",
              currentValue: `${pointsPercentage}/100`,
              targetValue: `${expTarget}/100`,
              segmentFocus: segmentCtx,
            },
            {
              dimension: "Competitive / Execution Edge",
              currentValue: `${insightFactors.competitiveEdgeScore}/100`,
              targetValue: `${edgeTarget}/100`,
              segmentFocus: insightFactors.marketSegment,
            },
          ],
          rationale: `Respondent achieved ${pointsPercentage}% across ${campaignTitle} with primary status "${insightFactors.strategicStatusLabel}".`,
          recommended_actions: [
            `Review evidence against key gap: ${topGap}`,
            "Confirm stakeholder alignment with decision panel",
          ],
        },
        {
          option_label: "Option B: Targeted 20-Minute Calibration Deep Dive",
          fit_tag: "Targeted Verification",
          priority: "P1 - Validation",
          timeline: "Days 15–30 (Weeks 3–4)",
          owner: "Domain Specialist Reviewer",
          trade_offs: "Adds 1 calibration checkpoint before full commitment.",
          expected_outcome_kpi: `Resolve 100% of remaining moderation flags (${insightFactors.identifiedGaps.length} identified)`,
          dimension_impacts: [
            {
              dimension: "Gap Resolution",
              currentValue: `${insightFactors.identifiedGaps.length} open item(s)`,
              targetValue: "0 unverified gaps",
              segmentFocus: insightFactors.respondentView,
            },
          ],
          rationale: "Addresses minor rubric ambiguities or elaboration areas surfaced during screening.",
          recommended_actions: [
            `Probe "${topGap}" with concrete scenario benchmarks`,
            "Update admin verification sign-off in DiagnosticOS report",
          ],
        },
        {
          option_label: "Option C: Phased Onboarding / Growth Monitoring Track",
          fit_tag: "Progressive Scale",
          priority: "P2 - 90-Day Growth",
          timeline: "Months 1–3 (30–90 Days)",
          owner: "Program & Enablement Lead",
          trade_offs: "Phased milestone gating balances governance control with delivery velocity.",
          expected_outcome_kpi: `Achieve ${growthTarget}% Development & Readiness score by Day 90`,
          dimension_impacts: [
            {
              dimension: "Development Growth",
              currentValue: `${insightFactors.developmentGrowthScore}/100`,
              targetValue: `${growthTarget}/100`,
              segmentFocus: segmentCtx,
            },
          ],
          rationale: insightFactors.developmentGrowthSummary,
          recommended_actions: [
            "Establish 30/60/90-day milestone scorecards",
            "Schedule follow-up benchmark checkpoint at Day 60",
          ],
        },
      ];

  const mergeOption = (aiOpt: any, fallback: RichStrategicOption): RichStrategicOption => {
    if (!aiOpt) return fallback;
    const rawImpacts = Array.isArray(aiOpt.dimension_impacts || aiOpt.dimensionImpacts)
      ? (aiOpt.dimension_impacts || aiOpt.dimensionImpacts).map((d: any) => ({
          dimension: String(d.dimension || "Dimension"),
          currentValue: String(d.current_value ?? d.currentValue ?? "Baseline"),
          targetValue: String(d.target_value ?? d.targetValue ?? "Target"),
          segmentFocus: d.segment_focus || d.segmentFocus || undefined,
        }))
      : fallback.dimension_impacts;

    const actions =
      Array.isArray(aiOpt.recommended_actions || aiOpt.recommendedActions) &&
      (aiOpt.recommended_actions || aiOpt.recommendedActions).length > 0
        ? (aiOpt.recommended_actions || aiOpt.recommendedActions).map(String)
        : fallback.recommended_actions;

    return {
      option_label: firstNonEmpty(aiOpt.option_label, aiOpt.title, fallback.option_label),
      fit_tag: firstNonEmpty(aiOpt.fit_tag, aiOpt.suitability, fallback.fit_tag),
      priority: firstNonEmpty(aiOpt.priority, fallback.priority),
      timeline: firstNonEmpty(aiOpt.timeline, fallback.timeline),
      owner: firstNonEmpty(aiOpt.owner, fallback.owner),
      trade_offs: firstNonEmpty(aiOpt.trade_offs, aiOpt.tradeOffs, fallback.trade_offs),
      expected_outcome_kpi: firstNonEmpty(
        aiOpt.expected_outcome_kpi,
        aiOpt.expectedOutcomeKpi,
        fallback.expected_outcome_kpi
      ),
      dimension_impacts: rawImpacts.length > 0 ? rawImpacts : fallback.dimension_impacts,
      rationale: firstNonEmpty(aiOpt.rationale, aiOpt.description, fallback.rationale),
      recommended_actions: actions,
    };
  };

  const defaultRoadmap: RichRoadmapPhase[] = isMarketOrProduct
    ? [
        {
          phase: "Phase 1: Immediate Gap Triage & Alignment",
          timeframe: "Weeks 1–2 (Days 1–14)",
          owner: "Product & Customer Success",
          focus_dimensions: ["Customer Expectations", "Adoption Blockers"],
          focusDimensions: ["Customer Expectations", "Adoption Blockers"],
          target_kpi: `Close top blocker ("${topGap.slice(0, 48)}")`,
          targetKpi: `Close top blocker ("${topGap.slice(0, 48)}")`,
          objectives: [
            `Audit & remediate "${topGap}" across active ${insightFactors.marketSegment} accounts`,
            `Align onboarding experience for ${insightFactors.ageCohort.split(" (")[0]} stakeholders`,
          ],
        },
        {
          phase: "Phase 2: Competitive Edge & Service Lift",
          timeframe: "Weeks 3–8 (Days 15–60)",
          owner: "Product Engineering & GTM",
          focus_dimensions: ["Competitive Edge", "Product & Service Fit"],
          focusDimensions: ["Competitive Edge", "Product & Service Fit"],
          target_kpi: `Competitive Edge ${insightFactors.competitiveEdgeScore}% → ${edgeTarget}%`,
          targetKpi: `Competitive Edge ${insightFactors.competitiveEdgeScore}% → ${edgeTarget}%`,
          objectives: [
            "Ship high-leverage differentiators addressing rival strengths",
            `Convert "${insightFactors.adoptionStatus}" users into full production advocates`,
          ],
        },
        {
          phase: "Phase 3: Development Growth & Market Scale",
          timeframe: "Months 3–6 (Days 61–180)",
          owner: "Executive Strategy & Expansion",
          focus_dimensions: ["Development Growth", insightFactors.marketRegion],
          focusDimensions: ["Development Growth", insightFactors.marketRegion],
          target_kpi: `Growth Index ${insightFactors.developmentGrowthScore}% → ${growthTarget}%`,
          targetKpi: `Growth Index ${insightFactors.developmentGrowthScore}% → ${growthTarget}%`,
          objectives: [
            `Scale feature/service expansion across ${insightFactors.marketRegion} (${insightFactors.marketSegment})`,
            "Re-benchmark customer expectations vs. competition with DiagnosticOS cohort pulse",
          ],
        },
      ]
    : [
        {
          phase: "Phase 1: Immediate Diagnostic Review",
          timeframe: "Weeks 1–2 (Days 1–14)",
          owner: "Screening Administrator",
          focus_dimensions: ["Scorecard Verification", "Risk Triage"],
          focusDimensions: ["Scorecard Verification", "Risk Triage"],
          target_kpi: `100% scorecard sign-off (${pointsPercentage}% baseline)`,
          targetKpi: `100% scorecard sign-off (${pointsPercentage}% baseline)`,
          objectives: [
            `Verify transcript evidence & gap: ${topGap}`,
            "Distribute stakeholder report summary for panel consensus",
          ],
        },
        {
          phase: "Phase 2: Targeted Calibration & Enablement",
          timeframe: "Weeks 3–6 (Days 15–45)",
          owner: "Domain / Functional Lead",
          focus_dimensions: ["Expectation Alignment", "Competitive Execution"],
          focusDimensions: ["Expectation Alignment", "Competitive Execution"],
          target_kpi: `Expectation Fit ≥ ${expTarget}%`,
          targetKpi: `Expectation Fit ≥ ${expTarget}%`,
          objectives: [
            "Conduct structured follow-up on flagged areas",
            "Confirm execution milestones & tooling readiness",
          ],
        },
        {
          phase: "Phase 3: Continuous Outcome & Growth Tracking",
          timeframe: "Months 2–4 (Days 46–120)",
          owner: "Executive Sponsor",
          focus_dimensions: ["Development Growth", insightFactors.marketRegion],
          focusDimensions: ["Development Growth", insightFactors.marketRegion],
          target_kpi: `Growth Index ${insightFactors.developmentGrowthScore}% → ${growthTarget}%`,
          targetKpi: `Growth Index ${insightFactors.developmentGrowthScore}% → ${growthTarget}%`,
          objectives: [
            "Track 90-day delivery & adoption benchmarks",
            "Re-run comparative cohort assessment",
          ],
        },
      ];

  const mergeRoadmap = (aiPhase: any, fallback: RichRoadmapPhase): RichRoadmapPhase => {
    if (!aiPhase) return fallback;
    const dims = Array.isArray(aiPhase.focus_dimensions || aiPhase.focusDimensions)
      ? (aiPhase.focus_dimensions || aiPhase.focusDimensions).map(String)
      : fallback.focus_dimensions;
    const objs =
      Array.isArray(aiPhase.objectives) && aiPhase.objectives.length > 0
        ? aiPhase.objectives.map(String)
        : fallback.objectives;
    const kpi = firstNonEmpty(aiPhase.target_kpi, aiPhase.targetKpi, fallback.target_kpi);
    return {
      phase: firstNonEmpty(aiPhase.phase, fallback.phase),
      timeframe: firstNonEmpty(aiPhase.timeframe, fallback.timeframe),
      owner: firstNonEmpty(aiPhase.owner, fallback.owner),
      focus_dimensions: dims,
      focusDimensions: dims,
      target_kpi: kpi,
      targetKpi: kpi,
      objectives: objs,
    };
  };

  return {
    strategicOptions: defaultOptions.map((fb, idx) => mergeOption(aiOptions[idx], fb)),
    progressiveRoadmap: defaultRoadmap.map((fb, idx) => mergeRoadmap(aiRoadmap[idx], fb)),
  };
}

export interface TurnSummarySource {
  insightCategory: string;
  rawInput?: string;
  digestedSummary?: string;
  extractedEntities?: string[];
  pointsAwarded?: number;
  maxPoints?: number;
  scoringExplanation?: string;
}

/**
 * Builds deterministic positive indicators, negative risk/gap indicators, and category breakdowns
 * from graded question turns whenever the LLM omits or returns empty arrays.
 */
export function buildFallbackReportSections(turns: TurnSummarySource[]) {
  const positiveIndicators = turns
    .filter((t) => (t.pointsAwarded ?? 0) >= (t.maxPoints || 20) * 0.7)
    .map((t) => {
      const claims = detectUncorroboratedNumericClaims(t.rawInput || "");
      const claimTag =
        claims.length > 0
          ? `Self-Reported Claim (${claims.slice(0, 2).join(", ")}) — Unverified`
          : `Transcript Claim — ${t.insightCategory}`;
      return {
        title: claimTag,
        evidence:
          coerceDisplayText(t.rawInput || t.digestedSummary || "").slice(0, 180) ||
          "Self-reported response captured.",
        category: t.insightCategory || "General",
        evidenceStatus: (claims.length > 0 ? "SELF_REPORTED_UNVERIFIED" : "NEEDS_VERIFICATION") as
          | "SELF_REPORTED_UNVERIFIED"
          | "NEEDS_VERIFICATION",
      };
    });

  const claimVerificationGaps = turns
    .map((t) => ({
      cat: t.insightCategory || "General",
      claims: detectUncorroboratedNumericClaims(t.rawInput || ""),
    }))
    .filter((item) => item.claims.length > 0)
    .map((item) => ({
      title: `Uncorroborated Metric Claim (${item.claims.slice(0, 2).join(", ")})`,
      detail: `Participant self-reported numeric figure(s) in ${item.cat} without independent documentary proof. Verify via baseline logs, sponsor reference, or audit artifact before relying on this ROI/metric.`,
      severity: "MODERATE" as const,
    }));

  const negativeIndicators = [
    ...turns
      .filter((t) => (t.pointsAwarded ?? 0) < (t.maxPoints || 20) * 0.7)
      .map((t) => ({
        title: `Elaboration Area in ${t.insightCategory}`,
        detail:
          coerceDisplayText(t.scoringExplanation) ||
          `Additional depth recommended for ${t.insightCategory}.`,
        severity: "LOW" as const,
      })),
    ...claimVerificationGaps,
  ];

  const categoryInsights = Array.from(new Set(turns.map((t) => t.insightCategory || "General"))).map(
    (cat) => {
      const catTurns = turns.filter((t) => (t.insightCategory || "General") === cat);
      const catEarned = catTurns.reduce((s, t) => s + (t.pointsAwarded ?? 0), 0);
      const catMax = catTurns.reduce((s, t) => s + (t.maxPoints || 20), 0);
      const catPct = catMax > 0 ? Math.round((catEarned / catMax) * 100) : 80;
      return {
        category: cat,
        score: catPct,
        risk_or_confidence_label: catPct >= 75 ? "High Confidence" : "Moderate Verification",
        digested_narrative:
          catTurns.map((t) => coerceDisplayText(t.digestedSummary)).filter(Boolean).join(" ") ||
          "Responses evaluated against pillar rubric.",
        key_entities_and_metrics: coerceStringList(
          catTurns.flatMap((t) => t.extractedEntities || [])
        ).slice(0, 5),
      };
    }
  );

  return { positiveIndicators, negativeIndicators, categoryInsights };
}

