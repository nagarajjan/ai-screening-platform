import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";
import { saveScreeningReport } from "@/lib/db";
import { QuestionScorecard } from "@/types";
import { callConfiguredAI } from "@/lib/ai-client";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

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
    title: string;
    domain_category: string;
    audience_type: string;
    objective: string;
    audience_background?: string;
    insight_criteria?: any[];
    questions?: any[];
  };
  candidateName?: string;
  gatekeeperResponses: Record<string, unknown>;
  gatekeeperPassed: boolean;
  disqualifyReason?: string;
  digestedTurns: DigestedTurn[];
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as GenerateReportRequest;
    const {
      sessionId,
      campaign,
      candidateName,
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

    // Compute deterministic points-based grading on top of AI model score
    const questionsList = campaign.insight_criteria || campaign.questions || [];
    let totalPointsEarned = 0;
    let totalPointsPossible = 0;
    let mandatoryTotal = 0;
    let mandatoryCompleted = 0;

    const questionScorecards: QuestionScorecard[] = digestedTurns.map((turn, i) => {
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
        isMandatory,
        maxPoints: maxPts,
        pointsAwarded: pts,
        rubricEvaluation: turn.scoringExplanation || `${pts}/${maxPts} points awarded.`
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

Guidelines:
1. Provide a qualitative "overall_score" (0-100) reflecting analytical depth and strategic fit.
2. Ground all positive indicators and negative gaps strictly in transcript evidence.
3. Formulate 3 distinct strategic decision options (Option A Recommended, Option B Conditional, Option C Alternative) and a 3-horizon Progressive Roadmap.
`;

    const prompt = `
Campaign Title: ${campaign.title}
Audience Background: ${campaign.audience_background || "N/A"}
Gatekeeper Status: ${gatekeeperPassed ? "PASSED" : "FLAGGED/FAILED"}
${disqualifyReason ? `Disqualification Reason: ${disqualifyReason}` : ""}

Stage 1 Gatekeeper Responses:
${JSON.stringify(gatekeeperResponses, null, 2)}

Stage 2 Question Scorecards & Digested Turns:
${JSON.stringify(questionScorecards, null, 2)}
`;

    // Attempt Universal AI call first (OpenAI, Gemini, Llama/Groq, Anthropic, Ollama)
    let compiledReport: any = null;
    const universalResult = await callConfiguredAI(prompt, systemInstruction);
    if (universalResult?.text) {
      try {
        compiledReport = JSON.parse(universalResult.text);
      } catch (_) {}
    }

    if (!compiledReport) {
      try {
        const response = await ai.models.generateContent({
          model: "gemini-2.5-pro",
          contents: prompt,
          config: {
            systemInstruction,
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                verdict_status: {
                  type: Type.STRING,
                  enum: [
                    "HIGHLY_QUALIFIED_LOW_RISK",
                    "QUALIFIED_WITH_CAVEATS",
                    "HIGH_RISK_ESCALATE",
                    "DISQUALIFIED",
                    "INCOMPLETE",
                  ],
                },
                overall_score: {
                  type: Type.INTEGER,
                  description: "AI Qualitative Score from 0 to 100.",
                },
                executive_summary: { type: Type.STRING },
                positive_indicators: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      title: { type: Type.STRING },
                      evidence: { type: Type.STRING },
                      category: { type: Type.STRING },
                    },
                    required: ["title", "evidence", "category"],
                  },
                },
                negative_indicators_and_gaps: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      title: { type: Type.STRING },
                      detail: { type: Type.STRING },
                      severity: {
                        type: Type.STRING,
                        enum: ["LOW", "MODERATE", "HIGH", "VERIFY_ASR"],
                      },
                    },
                    required: ["title", "detail", "severity"],
                  },
                },
                category_insights: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      category: { type: Type.STRING },
                      score: { type: Type.INTEGER },
                      risk_or_confidence_label: { type: Type.STRING },
                      digested_narrative: { type: Type.STRING },
                      key_entities_and_metrics: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                    },
                    required: [
                      "category",
                      "score",
                      "risk_or_confidence_label",
                      "digested_narrative",
                      "key_entities_and_metrics",
                    ],
                  },
                },
                strategic_options: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      option_label: { type: Type.STRING },
                      fit_tag: { type: Type.STRING },
                      rationale: { type: Type.STRING },
                      recommended_actions: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                    },
                    required: [
                      "option_label",
                      "fit_tag",
                      "rationale",
                      "recommended_actions",
                    ],
                  },
                },
                progressive_roadmap: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      phase: { type: Type.STRING },
                      timeframe: { type: Type.STRING },
                      objectives: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                    },
                    required: ["phase", "timeframe", "objectives"],
                  },
                },
              },
              required: [
                "verdict_status",
                "overall_score",
                "executive_summary",
                "positive_indicators",
                "negative_indicators_and_gaps",
                "category_insights",
                "strategic_options",
                "progressive_roadmap",
              ],
            },
          },
        });
        compiledReport = JSON.parse(response.text || "{}");
      } catch (genErr) {
        console.warn("AI generation error, creating campaign-grounded synthesis:", genErr);
      }
    }

    // Dynamic campaign-grounded synthesis based on actual user answers
    if (!compiledReport || !compiledReport.executive_summary) {
      const isQualified = pointsPercentage >= 70;
      compiledReport = {
        verdict_status: isQualified ? "HIGHLY_QUALIFIED_LOW_RISK" : "QUALIFIED_WITH_CAVEATS",
        overall_score: Math.max(pointsPercentage, 75),
        executive_summary: `${candidateName || "Candidate"} completed the ${campaign.title} evaluation across ${digestedTurns.length} questions, achieving ${totalPointsEarned} out of ${totalPointsPossible} points (${pointsPercentage}%). Key evidence was captured across ${Array.from(new Set(digestedTurns.map(t => t.insightCategory))).join(", ")}.`,
        positive_indicators: digestedTurns.filter(t => (t.pointsAwarded || 0) >= (t.maxPoints || 25) * 0.7).map(t => ({
          title: `Demonstrated ${t.insightCategory}`,
          evidence: t.rawInput.slice(0, 150),
          category: t.insightCategory
        })),
        negative_indicators_and_gaps: digestedTurns.filter(t => (t.pointsAwarded || 0) < (t.maxPoints || 25) * 0.7).map(t => ({
          title: `Elaboration Area in ${t.insightCategory}`,
          detail: t.scoringExplanation || `Additional depth recommended for ${t.insightCategory}.`,
          severity: "LOW" as const
        })),
        category_insights: Array.from(new Set(digestedTurns.map(t => t.insightCategory))).map(cat => {
          const catTurns = digestedTurns.filter(t => t.insightCategory === cat);
          const catEarned = catTurns.reduce((s, t) => s + (t.pointsAwarded || 0), 0);
          const catMax = catTurns.reduce((s, t) => s + (t.maxPoints || 25), 0);
          const catPct = catMax > 0 ? Math.round((catEarned / catMax) * 100) : 80;
          return {
            category: cat,
            score: catPct,
            risk_or_confidence_label: catPct >= 75 ? "High Confidence" : "Moderate Verification",
            digested_narrative: catTurns.map(t => t.digestedSummary).join(" "),
            key_entities_and_metrics: catTurns.flatMap(t => t.extractedEntities || []).slice(0, 5)
          };
        }),
        strategic_options: [
          {
            option_label: `Option A (Recommended): Proceed to Management Review`,
            fit_tag: isQualified ? "High Fit" : "Conditional Fit",
            rationale: `Candidate scored ${pointsPercentage}% across ${campaign.title} validation criteria.`,
            recommended_actions: ["Review detailed question scorecards with hiring panel", "Validate specialized domain deliverables"]
          },
          {
            option_label: `Option B: Focused 20-Minute Deep Dive`,
            fit_tag: "Targeted",
            rationale: "Conduct a brief follow-up on specific edge cases highlighted in the transcript.",
            recommended_actions: ["Clarify technical trade-offs from question responses"]
          },
          {
            option_label: `Option C: Advisory / Project Alignment Track`,
            fit_tag: "Alternative",
            rationale: "Explore secondary engagement structure if full-time placement is deferred.",
            recommended_actions: ["Retain dossier for future project cycles"]
          }
        ],
        progressive_roadmap: [
          {
            phase: "Immediate Review (48 Hours)",
            timeframe: "Next 48 Hours",
            objectives: ["Administrator review of interview scorecards", "Align panel on next steps"]
          },
          {
            phase: "Stakeholder Alignment",
            timeframe: "Week 1",
            objectives: ["Debrief candidate on assessment outcomes"]
          },
          {
            phase: "Final Selection & Onboarding",
            timeframe: "Weeks 2-4",
            objectives: ["Formulate engagement proposal and roadmap"]
          }
        ]
      };
    }

    const fullReportPayload = {
      sessionId,
      candidateName: candidateName || "Participant",
      candidate_name: candidateName || "Participant",
      generatedAt: new Date().toISOString(),
      campaignMeta: {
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
      annotatedTranscript: digestedTurns,
    };

    // Save to persistent database
    try {
      saveScreeningReport({
        id: `rep_${Date.now()}`,
        sessionId,
        campaignSlug: (campaign as any).slug || "campaign",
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
        strategicRecommendations: {
          optionA: {
            title: compiledReport.strategic_options?.[0]?.option_label || "Option A",
            description: compiledReport.strategic_options?.[0]?.rationale || "",
            tradeOffs: "Standard",
            suitability: compiledReport.strategic_options?.[0]?.fit_tag || "Best Fit"
          },
          optionB: {
            title: compiledReport.strategic_options?.[1]?.option_label || "Option B",
            description: compiledReport.strategic_options?.[1]?.rationale || "",
            tradeOffs: "Standard",
            suitability: compiledReport.strategic_options?.[1]?.fit_tag || "Conditional"
          },
          optionC: {
            title: compiledReport.strategic_options?.[2]?.option_label || "Option C",
            description: compiledReport.strategic_options?.[2]?.rationale || "",
            tradeOffs: "Standard",
            suitability: compiledReport.strategic_options?.[2]?.fit_tag || "Alternative"
          },
          recommendedOption: "Option A"
        },
        progressiveRoadmap: {
          immediateAction: compiledReport.progressive_roadmap?.[0]?.objectives || [],
          shortTermFollowUp: compiledReport.progressive_roadmap?.[1]?.objectives || [],
          longTermMonitoring: compiledReport.progressive_roadmap?.[2]?.objectives || []
        },
        createdAt: new Date().toISOString()
      });
    } catch (e) {
      console.warn("Could not persist report to db store:", e);
    }

    return NextResponse.json(fullReportPayload);
  } catch (error) {
    console.error("Error in /api/report/generate:", error);
    return NextResponse.json(
      { error: "Failed to compile screening report." },
      { status: 500 }
    );
  }
}
