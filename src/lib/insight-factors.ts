import { ReportInsightFactors } from "@/types";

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
      return val.map(String).join(", ");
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

  const { cohort, summary: defaultAgeSummary } = computeAgeCohort(age);

  const respondentView = firstNonEmpty(
    aiFactors.respondent_view,
    aiFactors.respondentView,
    gatekeeperResponses.gk_respondent_view,
    gatekeeperResponses.gk_role,
    gatekeeperResponses.respondent_view,
    "Participant / Business Stakeholder"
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
      ? "Strong Adoption Momentum"
      : pointsPercentage >= 65
      ? "Partial / Selective Adoption"
      : "At-Risk / Early Exploration"
  );

  const expectationAlignmentScore = clampScore(
    aiFactors.expectation_alignment_score ?? aiFactors.expectationAlignmentScore,
    pickCategoryScore(
      ["expectation", "customer", "value", "empathize", "product"],
      digestedTurns,
      categoryBreakdowns,
      pointsPercentage
    )
  );

  const competitiveEdgeScore = clampScore(
    aiFactors.competitive_edge_score ?? aiFactors.competitiveEdgeScore,
    pickCategoryScore(
      ["competitive", "competition", "edge", "differentiation", "roi"],
      digestedTurns,
      categoryBreakdowns,
      Math.max(pointsPercentage - 4, 50)
    )
  );

  const developmentGrowthScore = clampScore(
    aiFactors.development_growth_score ?? aiFactors.developmentGrowthScore,
    pickCategoryScore(
      ["growth", "development", "expansion", "roadmap", "outlook", "ideation"],
      digestedTurns,
      categoryBreakdowns,
      pointsPercentage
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
