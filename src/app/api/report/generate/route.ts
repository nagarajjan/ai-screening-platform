import { NextRequest, NextResponse } from "next/server";
import { saveScreeningReport, saveTranscriptTurn, getStorageStatus, getCampaignBySlug, getSessionById } from "@/lib/db";
import { QuestionScorecard } from "@/types";
import { callConfiguredAI } from "@/lib/ai-client";
import {
  buildInsightFactors,
  buildDynamicRecommendationsAndRoadmap,
  buildFallbackReportSections,
  coerceDisplayText,
  coerceStringList,
} from "@/lib/insight-factors";

interface DigestedTurn {
  turnIndex: number;
  questionId: string;
  insightCategory: string;
  questionText: string;
  rawInput: string;
  normalizedInput: string;
  appliedCorrections: Array<{ from: string; to: string }>;
  digestedSummary: string;
  extractedEntities: string[];
  sentimentFlag:
    | "POSITIVE"
    | "NEUTRAL"
    | "NEGATIVE_RISK"
    | "NEEDS_VERIFICATION";
  matchedPositiveSignals: string[];
  matchedNegativeSignals: string[];
  pointsAwarded?: number;
  maxPoints?: number;
  scoringExplanation?: string;
  isMandatory?: boolean;
  timestamp?: string;
}

interface GenerateReportRequest {
  sessionId: string;
  campaign: {
    slug?: string;
    title: string;
    domain_category: string;
    audience_type: string;
    objective: string;
    audience_background?: string;
    insight_criteria?: any[];
    questions?: any[];
    assigned_model_id?: string;
    assignedModelId?: string;
    ollama_model_tag?: string;
    ollamaModelTag?: string;
    ollama_base_url?: string;
    ollamaBaseUrl?: string;
  };
  modality?: "voice" | "text";
  candidateName?: string;
  candidateEmail?: string;
  candidateRole?: string;
  participantIntake?: {
    displayName?: string;
    email: string;
    age: number | string;
    country: string;
    phone?: string;
    race?: string;
    gender?: string;
    hidePiiRequested: boolean;
  };
  gatekeeperResponses: Record<string, unknown>;
  gatekeeperPassed: boolean;
  disqualifyReason?: string;
  digestedTurns: Array<DigestedTurn & { audioDataUrl?: string; candidateComments?: string }>;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as GenerateReportRequest;
    const {
      sessionId,
      campaign,
      modality = "voice",
      candidateName,
      candidateEmail,
      candidateRole,
      participantIntake,
      gatekeeperResponses,
      gatekeeperPassed,
      disqualifyReason,
      digestedTurns = [],
    } = body;

    if (!sessionId || !campaign) {
      return NextResponse.json(
        { error: "sessionId and campaign metadata are required." },
        { status: 400 }
      );
    }

    // Deduplicate turns by questionId / questionIndex so retries or double-taps never duplicate answers
    const uniqueTurnsMap = new Map<string, (typeof digestedTurns)[number]>();
    digestedTurns.forEach((turn, idx) => {
      const key = turn.questionId || `idx_${turn.turnIndex ?? idx}`;
      uniqueTurnsMap.set(key, turn);
    });
    const uniqueTurns = Array.from(uniqueTurnsMap.values());

    // Compute deterministic points-based grading on top of AI model score
    const questionsList = campaign.insight_criteria || campaign.questions || [];
    let totalPointsEarned = 0;
    let totalPointsPossible = 0;
    let mandatoryTotal = 0;
    let mandatoryCompleted = 0;

    const questionScorecards: QuestionScorecard[] = uniqueTurns.map((turn, i) => {
      const qMeta = questionsList[i] || {};
      const maxPts = turn.maxPoints || qMeta.max_points || qMeta.maxPoints || 25;
      const pts = turn.pointsAwarded !== undefined ? turn.pointsAwarded : Math.round(maxPts * 0.9);
      const isMandatory = turn.isMandatory !== undefined ? turn.isMandatory : (qMeta.is_mandatory !== false);

      totalPointsPossible += maxPts;
      totalPointsEarned += pts;

      if (isMandatory) {
        mandatoryTotal++;
        if (pts > 0) mandatoryCompleted++;
      }

      return {
        questionId: turn.questionId || `q_${i+1}`,
        category: turn.insightCategory || "General",
        questionText: turn.questionText || `Question ${i+1}`,
        candidateAnswer: (turn.rawInput || turn.normalizedInput || "").replace(/^(understood[.,!]?\s*)?(thank you for (detailing|sharing|noting|clarifying)[^.!?]*[.!?]\s*)/i, "").trim(),
        ...(turn.candidateComments ? { candidateComments: turn.candidateComments } : {}),
        isMandatory,
        maxPoints: maxPts,
        pointsAwarded: pts,
        rubricEvaluation: turn.scoringExplanation || `${pts}/${maxPts} points awarded.`,
        ...(turn.audioDataUrl ? { audioDataUrl: turn.audioDataUrl } : {})
      };
    });

    const pointsPercentage = totalPointsPossible > 0 ? Math.round((totalPointsEarned / totalPointsPossible) * 100) : 90;

    const systemInstruction = `
You are an executive diagnostic report compiler for a domain-agnostic screening, survey & design thinking platform.
Synthesize Stage 1 gatekeeper checks, Stage 2 validated screening turns, and the quantitative scoring rubrics into a structured, executive report tailored specifically to:
- Domain Category: "${campaign.domain_category}"
- Target Audience: "${campaign.audience_type}"
- Screening / Survey Objective: "${campaign.objective}"

Total Points Earned: ${totalPointsEarned} / ${totalPointsPossible} (${pointsPercentage}%).

Guidelines (return valid JSON matching these exact top-level keys):
1. "verdict_status": string (e.g., "CONDITIONAL_PENDING_VERIFICATION", "QUALIFIED_WITH_CAVEATS", or "HIGH_ALIGNMENT_GROWTH_READY") and "overall_score" (number 0-100) reflecting analytical depth, rubric differentiation, and evidentiary caution. Never treat self-reported claims as verified proof.
2. "executive_summary": a single plain text string (do NOT return an object) summarizing key outcomes, strengths, and explicitly stating which quantitative claims (such as ROI percentages or turnaround improvements) remain unverified self-reports pending human corroboration.
3. "positive_indicators": array of { "title": string, "evidence": string, "category": string } grounded strictly in transcript evidence; label self-reported metrics as "(Self-Reported Claim)" rather than "Proved".
4. "negative_indicators_and_gaps": array of { "title": string, "detail": string, "severity": "LOW" | "MODERATE" | "HIGH" } grounded strictly in transcript evidence — include any uncorroborated quantitative ROI/performance claims requiring independent verification.
5. "category_insights": array of { "category": string, "score": number (0-100), "risk_or_confidence_label": string, "digested_narrative": string, "key_entities_and_metrics": string[] }. Each category score MUST be independently justified from its specific rubric turn(s) — never clone identical scores across distinct categories.
6. "strategic_options": 3 distinct strategic decision options (Option A Recommended, Option B Conditional, Option C Alternative) with explicit "option_label", "fit_tag", "timeline", "priority", "owner", "trade_offs", "expected_outcome_kpi", "rationale", "recommended_actions" (string[]), and "dimension_impacts" (array of { "dimension", "current_value", "target_value", "segment_focus" }), plus a 3-horizon "progressive_roadmap" with { "phase", "timeframe", "owner", "focus_dimensions", "target_kpi", "objectives" }.
7. "insight_factors": JSON object summarizing multi-factor survey intelligence segmented by:
   - "age_cohort": respondent age cohort bracket & implication summary ("age_cohort_summary")
   - "market_region" & "market_segment": market geography and industry sector
   - "respondent_view" & "adoption_status": perspective (customer vs business owner vs product team) and current adoption status
   - "expectation_alignment_score" (0-100), "competitive_edge_score" (0-100) + "competitive_edge_summary", "development_growth_score" (0-100) + "development_growth_summary"
   - "identified_gaps": concise array of actionable product/service/market/competitive gaps
   - "strategic_status_label": concise status label for executive review
`;

    const hidePii = participantIntake?.hidePiiRequested !== false;
    const anonymizedLabel = `Participant #${sessionId}`;
    const demographicSummary = participantIntake
      ? `Age Group/Age: ${participantIntake.age || "N/A"}, Country: ${participantIntake.country || "N/A"}${hidePii ? " (Personal PII Redacted)" : ""}`
      : "Standard Participant";

    const prompt = `
Campaign Title: ${campaign.title}
Participant Reference: ${anonymizedLabel}
Non-Identifying Demographics: ${demographicSummary}
Audience Background: ${campaign.audience_background || "N/A"}
Gatekeeper Status: ${gatekeeperPassed ? "PASSED" : "FLAGGED/FAILED"}
${disqualifyReason ? `Disqualification Reason: ${disqualifyReason}` : ""}

Stage 1 Gatekeeper Responses:
${JSON.stringify(gatekeeperResponses, null, 2)}

Stage 2 Question Scorecards & Digested Turns:
${JSON.stringify(questionScorecards, null, 2)}
`;

    // Resolve campaign owner so AI model keys & saved report/session inherit owner isolation
    const dbCampaign = campaign.slug ? await getCampaignBySlug(campaign.slug) : null;
    const existingSession = await getSessionById(sessionId);
    const ownerUserId = dbCampaign?.ownerUserId || existingSession?.ownerUserId;
    const ownerName = dbCampaign?.ownerName || existingSession?.ownerName;
    const ownerTeam = dbCampaign?.ownerTeam || existingSession?.ownerTeam;

    // Universal AI call honoring campaign-bound / owner-bound model (Ollama, FreeModel, Anthropic, OpenAI, Gemini, Groq)
    const modelOverride = campaign.assigned_model_id || campaign.assignedModelId || undefined;
    const ollamaOptions = {
      ollamaModelTag: campaign.ollama_model_tag || campaign.ollamaModelTag || undefined,
      ollamaBaseUrl: campaign.ollama_base_url || campaign.ollamaBaseUrl || undefined,
    };

    let compiledReport: any = null;
    let modelUsedLabel = modelOverride || "Configured Platform AI";
    const universalResult = await callConfiguredAI(
      prompt,
      systemInstruction,
      modelOverride,
      ollamaOptions,
      ownerUserId
    );
    if (universalResult?.text) {
      modelUsedLabel = `${universalResult.modelUsed} (${universalResult.provider})`;
      try {
        const cleaned = universalResult.text.replace(/```json/gi, "").replace(/```/g, "").trim();
        compiledReport = JSON.parse(cleaned);
      } catch (err) {
        console.warn("Could not parse universal AI report JSON:", err);
      }
    }

    const fallbackSections = buildFallbackReportSections(uniqueTurns);
    const isQualified = pointsPercentage >= 70;
    const reportActor = hidePii ? anonymizedLabel : (candidateName || participantIntake?.displayName || "Participant");
    const defaultExecutiveSummary = `${reportActor} completed the ${campaign.title} evaluation across ${uniqueTurns.length} questions, achieving ${totalPointsEarned} out of ${totalPointsPossible} points (${pointsPercentage}%). Key evidence was captured across ${Array.from(new Set(uniqueTurns.map(t => t.insightCategory))).join(", ")}.`;

    if (!compiledReport || typeof compiledReport !== "object") {
      compiledReport = {};
    }

    compiledReport.verdict_status = coerceDisplayText(compiledReport.verdict_status) || (isQualified ? "HIGHLY_QUALIFIED_LOW_RISK" : "QUALIFIED_WITH_CAVEATS");
    compiledReport.overall_score = Number(compiledReport.overall_score) || Math.max(pointsPercentage, 75);
    compiledReport.executive_summary = coerceDisplayText(compiledReport.executive_summary) || defaultExecutiveSummary;

    if (!Array.isArray(compiledReport.positive_indicators) || compiledReport.positive_indicators.length === 0) {
      compiledReport.positive_indicators = fallbackSections.positiveIndicators;
    } else {
      compiledReport.positive_indicators = compiledReport.positive_indicators.map((p: any) => ({
        title: coerceDisplayText(p?.title || p?.indicator) || "Verified Strength",
        evidence: coerceDisplayText(p?.evidence),
        category: coerceDisplayText(p?.category) || "General",
      }));
    }

    if (!Array.isArray(compiledReport.negative_indicators_and_gaps) || compiledReport.negative_indicators_and_gaps.length === 0) {
      compiledReport.negative_indicators_and_gaps = fallbackSections.negativeIndicators;
    } else {
      compiledReport.negative_indicators_and_gaps = compiledReport.negative_indicators_and_gaps.map((n: any) => ({
        title: coerceDisplayText(n?.title || n?.indicator) || "Identified Gap",
        detail: coerceDisplayText(n?.detail || n?.evidence),
        severity: (coerceDisplayText(n?.severity) === "HIGH" ? "HIGH" : "LOW") as "LOW" | "HIGH",
      }));
    }

    if (!Array.isArray(compiledReport.category_insights) || compiledReport.category_insights.length === 0) {
      compiledReport.category_insights = fallbackSections.categoryInsights;
    } else {
      compiledReport.category_insights = compiledReport.category_insights.map((c: any) => ({
        category: coerceDisplayText(c?.category) || "General",
        score: Number(c?.score) || 80,
        risk_or_confidence_label: coerceDisplayText(c?.risk_or_confidence_label) || "High Confidence",
        digested_narrative: coerceDisplayText(c?.digested_narrative),
        key_entities_and_metrics: coerceStringList(c?.key_entities_and_metrics),
      }));
    }

    const insightFactors = buildInsightFactors({
      age: participantIntake?.age,
      country: participantIntake?.country,
      domainCategory: campaign.domain_category,
      gatekeeperResponses,
      digestedTurns: uniqueTurns,
      categoryBreakdowns: (compiledReport.category_insights || []).map((c: any) => ({
        category: c.category,
        score: c.score,
        digestedSummary: c.digested_narrative,
      })),
      negativeIndicators: (compiledReport.negative_indicators_and_gaps || []).map((n: any) => ({
        category: "General",
        indicator: n.title,
        evidence: n.detail,
      })),
      pointsPercentage,
      aiFactors: compiledReport.insight_factors || {},
    });

    const { strategicOptions, progressiveRoadmap } = buildDynamicRecommendationsAndRoadmap({
      campaignTitle: campaign.title,
      domainCategory: campaign.domain_category,
      insightFactors,
      pointsPercentage,
      aiOptions: compiledReport.strategic_options || [],
      aiRoadmap: compiledReport.progressive_roadmap || [],
    });
    compiledReport.strategic_options = strategicOptions;
    compiledReport.progressive_roadmap = progressiveRoadmap;

    const storage = getStorageStatus();
    const fullReportPayload = {
      sessionId,
      candidateName: candidateName || "Participant",
      candidate_name: candidateName || "Participant",
      candidate_email: candidateEmail || undefined,
      candidate_role: candidateRole || undefined,
      modality,
      generatedAt: new Date().toISOString(),
      campaignMeta: {
        slug: campaign.slug || "campaign",
        title: campaign.title,
        domainCategory: campaign.domain_category,
        audienceType: campaign.audience_type,
      },
      gatekeeperSummary: {
        passed: gatekeeperPassed,
        disqualifyReason: disqualifyReason || null,
        responses: gatekeeperResponses,
      },
      totalPointsEarned,
      totalPointsPossible,
      pointsPercentage,
      mandatoryQuestionsCompleted: mandatoryCompleted,
      mandatoryQuestionsTotal: mandatoryTotal,
      questionScorecards,
      ...compiledReport,
      insightFactors,
      annotatedTranscript: uniqueTurns,
      storage,
    };

    // Save to persistent database sequentially to prevent concurrent read-modify-write collisions
    try {
      for (let idx = 0; idx < uniqueTurns.length; idx++) {
        const t = uniqueTurns[idx];
        await saveTranscriptTurn({
          id: `turn_${sessionId}_${t.questionId || idx + 1}`,
          sessionId,
          questionId: t.questionId || `q_${idx + 1}`,
          questionIndex: idx,
          questionText: t.questionText,
          category: t.insightCategory || "General",
          rawParticipantInput: t.rawInput,
          normalizedParticipantInput: t.normalizedInput || t.rawInput,
          isNormalized: (t.appliedCorrections || []).length > 0,
          aiDigestedSummary: t.digestedSummary || "",
          aiResponseText: "",
          isValid: true,
          retryCount: 0,
          sentimentFlag: t.sentimentFlag || "POSITIVE",
          extractedEntities: { entities: t.extractedEntities || [] },
          matchedSignals: {
            positive: t.matchedPositiveSignals || [],
            negative: t.matchedNegativeSignals || [],
          },
          pointsAwarded: t.pointsAwarded,
          maxPoints: t.maxPoints,
          scoringExplanation: t.scoringExplanation,
          ...(t.candidateComments ? { candidateComments: t.candidateComments } : {}),
          ...(t.audioDataUrl ? { audioDataUrl: t.audioDataUrl } : {}),
          timestamp: t.timestamp || new Date().toISOString(),
        });
      }

      const toStoredOption = (opt: any, fallbackTitle: string) => ({
        title: opt?.option_label || fallbackTitle,
        description: opt?.rationale || "",
        tradeOffs: opt?.trade_offs || "Standard",
        suitability: opt?.fit_tag || "Recommended",
        timeline: opt?.timeline,
        priority: opt?.priority,
        owner: opt?.owner,
        expectedOutcomeKpi: opt?.expected_outcome_kpi,
        dimensionImpacts: opt?.dimension_impacts,
        recommendedActions: opt?.recommended_actions,
      });

      await saveScreeningReport(
        {
          id: `rep_${Date.now()}`,
          sessionId,
          campaignSlug: campaign.slug || "campaign",
          ...(ownerUserId ? { ownerUserId } : {}),
          ...(ownerName ? { ownerName } : {}),
          ...(ownerTeam ? { ownerTeam } : {}),
          candidateName: candidateName || "Participant",
          overallStatus: (compiledReport.verdict_status?.includes("QUALIFIED")
            ? "QUALIFIED / LOW RISK"
            : "CONDITIONAL / MODERATE RISK") as any,
          overallScore: compiledReport.overall_score || pointsPercentage,
          totalPointsEarned,
          totalPointsPossible,
          pointsPercentage,
          mandatoryQuestionsCompleted: mandatoryCompleted,
          mandatoryQuestionsTotal: mandatoryTotal,
          questionScorecards,
          executiveSynthesis: compiledReport.executive_summary || "",
          gatekeeperSummary: Object.entries(gatekeeperResponses || {}).map(([k, v]) => ({
            questionId: k,
            question: k,
            answer: v,
            passed: gatekeeperPassed
          })),
          positiveIndicators: (compiledReport.positive_indicators || []).map((p: any) => ({
            category: p.category,
            indicator: p.title,
            evidence: p.evidence,
            confidence: 90
          })),
          negativeIndicators: (compiledReport.negative_indicators_and_gaps || []).map((n: any) => ({
            category: "General",
            indicator: n.title,
            evidence: n.detail,
            riskLevel: n.severity === "HIGH" ? "HIGH" : "MEDIUM"
          })),
          categoryBreakdowns: (compiledReport.category_insights || []).map((c: any) => ({
            category: c.category,
            score: c.score,
            status: c.score >= 85 ? "STRONG" : "ADEQUATE",
            digestedSummary: c.digested_narrative,
            extractedEntities: { metrics: c.key_entities_and_metrics },
            riskLevel: c.risk_or_confidence_label?.toLowerCase().includes("risk") ? "HIGH" : "LOW",
            confidenceLevel: 90
          })),
          insightFactors,
          strategicRecommendations: {
            optionA: toStoredOption(strategicOptions[0], "Option A"),
            optionB: toStoredOption(strategicOptions[1], "Option B"),
            optionC: toStoredOption(strategicOptions[2], "Option C"),
            recommendedOption: "Option A"
          },
          progressiveRoadmap: {
            immediateAction: progressiveRoadmap[0]?.objectives || [],
            shortTermFollowUp: progressiveRoadmap[1]?.objectives || [],
            longTermMonitoring: progressiveRoadmap[2]?.objectives || [],
            horizons: progressiveRoadmap.map((h) => ({
              phase: h.phase,
              timeframe: h.timeframe,
              owner: h.owner,
              focusDimensions: h.focus_dimensions,
              targetKpi: h.target_kpi,
              objectives: h.objectives,
            })),
          },
          adminVerification: {
            verified: false
          },
          ...(participantIntake ? { participantIntake } : {}),
          modelUsed: modelUsedLabel,
          createdAt: new Date().toISOString()
        },
        {
          campaignSlug: campaign.slug || "campaign",
          ...(ownerUserId ? { ownerUserId } : {}),
          ...(ownerName ? { ownerName } : {}),
          ...(ownerTeam ? { ownerTeam } : {}),
          participantName: candidateName || participantIntake?.displayName || "Participant",
          participantEmail: candidateEmail || participantIntake?.email || "",
          participantRole: candidateRole || "",
          ...(participantIntake ? { participantIntake } : {}),
          modality,
          stage1Answers: gatekeeperResponses || {},
          currentQuestionIndex: uniqueTurns.length,
        }
      );
    } catch (e) {
      console.warn("Could not persist report to db store:", e);
    }

    // Never return confidential scores, diagnostics, or executive report payload to the candidate browser!
    return NextResponse.json({
      success: true,
      sessionId,
      generatedAt: fullReportPayload.generatedAt,
      status: "SUBMITTED",
      storage,
    });
  } catch (error) {
    console.error("Error in /api/report/generate:", error);
    return NextResponse.json(
      { error: "Failed to compile screening report." },
      { status: 500 }
    );
  }
}
