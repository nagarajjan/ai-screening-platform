import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";
import { getCampaignBySlug, getSessionById, saveSession, saveTranscriptTurn } from "@/lib/db";
import { TranscriptTurn, ScoringRubric } from "@/types";
import { callConfiguredAI, getAdminAIConfig } from "@/lib/ai-client";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

function normalizeText(input: string, map?: Record<string, string>): {
  normalizedText: string;
  appliedCorrections: Array<{ from: string; to: string }>;
} {
  let normalizedText = input;
  const appliedCorrections: Array<{ from: string; to: string }> = [];

  if (!map) {
    return { normalizedText, appliedCorrections };
  }

  for (const [rawTerm, canonicalTerm] of Object.entries(map)) {
    if (!rawTerm.trim()) continue;
    const escaped = rawTerm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`\\b${escaped}\\b`, "gi");
    if (regex.test(normalizedText)) {
      appliedCorrections.push({ from: rawTerm, to: canonicalTerm });
      normalizedText = normalizedText.replace(regex, canonicalTerm);
    }
  }

  return { normalizedText, appliedCorrections };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // Session-based format or direct runner format
    const sessionId = body.sessionId;
    const rawInput = (body.userInput || body.rawInput || "").trim();
    const questionIndex = body.questionIndex !== undefined ? body.questionIndex : 0;
    const retryCount = body.retryCount || 0;

    const session = sessionId ? getSessionById(sessionId) : null;
    const campaign = session ? getCampaignBySlug(session.campaignSlug) : null;
    const question = campaign?.questions?.[questionIndex];

    const domainCategory = body.domainCategory || campaign?.domainCategory || "General Assessment";
    const audienceType = body.audienceType || campaign?.targetAudienceType || "Participants";
    const objective = body.objective || campaign?.screeningObjective || "Screen candidates or survey participants";
    const agentPersona = body.agentPersona || campaign?.agentPersona || { name: "Jamie", tone: "Professional" };

    const activeQuestion = body.question || (question ? {
      id: question.id,
      insight_category: question.category,
      question: question.questionText,
      validation_rule: question.validationRule,
      positive_signals: question.positiveSignals,
      negative_signals: question.negativeSignals,
      is_mandatory: question.isMandatory !== undefined ? question.isMandatory : true,
      max_points: question.maxPoints || 25,
      scoring_rubric: question.scoringRubric
    } : {
      id: "q_default",
      insight_category: "General Fit",
      question: "Could you elaborate on your experience?",
      validation_rule: "Must give a concrete response.",
      positive_signals: ["Clear response"],
      negative_signals: ["Vague response"],
      is_mandatory: true,
      max_points: 25
    });

    // Sanitize raw input to strip any accidental conversational filler or audio echo
    const cleanRawInput = rawInput
      .replace(/^(understood[.,!]?\s*)?(thank you for (detailing|sharing|noting|clarifying)[^.!?]*[.!?]\s*)/i, "")
      .replace(/^(i have captured your key points[^.!?]*[.!?]\s*)/i, "")
      .trim() || rawInput.trim();

    const maxPoints = activeQuestion.max_points || activeQuestion.maxPoints || 25;
    const asrMap = body.asrNormalizationMap || campaign?.asrNormalizationMap || {};
    const { normalizedText, appliedCorrections } = normalizeText(cleanRawInput, asrMap);

    if (!cleanRawInput) {
      return NextResponse.json({ error: "User input is required." }, { status: 400 });
    }

    const systemInstruction = `
You are ${agentPersona.name}, an AI screening & survey evaluator operating in the "${domainCategory}" domain for "${audienceType}".
Tone: ${agentPersona.tone}.
Objective: ${objective}.
Max Grading Points for this question: ${maxPoints}.
Is Mandatory: ${activeQuestion.is_mandatory !== false}.

Your job on this turn is to:
1. Evaluate whether "normalized_user_input" satisfies the question's "validation_rule".
2. If incomplete/vague and retryCount < 2:
   - Set "is_valid": false
   - Set "points_awarded": 0
   - Set "scoring_explanation": explanation of why it lacks points
   - Write "assistant_reply": a brief targeted question asking specifically for the missing details.
3. If it satisfies the "validation_rule" (or retryCount >= 2):
   - Set "is_valid": true
   - Grade "points_awarded": an integer from 0 to ${maxPoints} based on positive signals and rubric depth (e.g. ${maxPoints} for strong concrete answer, ${Math.round(maxPoints * 0.65)} for partial credit, or lower if vague).
   - Set "scoring_explanation": a concise 1-sentence rubric rationale for the points awarded.
   - Write "assistant_reply": "" (Keep empty. Do not output conversational pleasantries, praise, or thank-you messages; the platform directly presents the next question).
4. Extract analytical summary, key entities, sentiment flag, and matched signals.
`;

    const prompt = `
Current Category: ${activeQuestion.insight_category || activeQuestion.category}
Question Asked: ${activeQuestion.question || activeQuestion.questionText}
Validation Rule: ${activeQuestion.validation_rule || activeQuestion.validationRule}
Positive Signals: ${JSON.stringify(activeQuestion.positive_signals || activeQuestion.positiveSignals || [])}
Negative Signals: ${JSON.stringify(activeQuestion.negative_signals || activeQuestion.negativeSignals || [])}
Scoring Rubric: ${JSON.stringify(activeQuestion.scoring_rubric || activeQuestion.scoringRubric || {})}
Current Retry Count: ${retryCount}
Max Points: ${maxPoints}

Raw User Input: ${rawInput}
Normalized User Input: ${normalizedText}
Applied ASR Corrections: ${JSON.stringify(appliedCorrections)}
`;

    // Try universal configured AI first (OpenAI, Gemini, Llama/Groq, Anthropic, Ollama)
    let parsed: any = null;
    const universalResult = await callConfiguredAI(prompt, systemInstruction);
    if (universalResult?.text) {
      try {
        parsed = JSON.parse(universalResult.text);
      } catch (_) {}
    }

    if (!parsed) {
      const response = await ai.models.generateContent({
        model: "gemini-2.5-pro",
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              is_valid: { type: Type.BOOLEAN },
              validation_reason: { type: Type.STRING },
              points_awarded: { type: Type.INTEGER },
              scoring_explanation: { type: Type.STRING },
              assistant_reply: { type: Type.STRING },
              digested_summary: { type: Type.STRING },
              extracted_entities: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              sentiment_flag: {
                type: Type.STRING,
                enum: [
                  "POSITIVE",
                  "NEUTRAL",
                  "NEGATIVE_RISK",
                  "NEEDS_VERIFICATION",
                ],
              },
              matched_positive_signals: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              matched_negative_signals: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: [
              "is_valid",
              "validation_reason",
              "points_awarded",
              "scoring_explanation",
              "assistant_reply",
              "digested_summary",
              "extracted_entities",
              "sentiment_flag",
              "matched_positive_signals",
              "matched_negative_signals",
            ],
          },
        },
      });
      parsed = JSON.parse(response.text || "{}");
    }

    // Fallback point calculations if missing
    let pointsAwarded = parsed.points_awarded;
    if (pointsAwarded === undefined) {
      pointsAwarded = parsed.is_valid ? Math.round(maxPoints * 0.9) : 0;
    }
    const scoringExplanation = parsed.scoring_explanation || `${pointsAwarded} / ${maxPoints} points awarded based on validation rubrics.`;

    // Save turn to db if session exists
    let savedTurn: TranscriptTurn | null = null;
    if (session && question) {
      savedTurn = {
        id: `turn-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        sessionId,
        questionId: question.id,
        questionIndex,
        questionText: question.questionText,
        category: question.category,
        rawParticipantInput: cleanRawInput,
        normalizedParticipantInput: normalizedText,
        isNormalized: appliedCorrections.length > 0,
        aiDigestedSummary: parsed.digested_summary,
        aiResponseText: parsed.assistant_reply,
        isValid: parsed.is_valid,
        retryCount,
        sentimentFlag: parsed.sentiment_flag,
        extractedEntities: { entities: parsed.extracted_entities },
        matchedSignals: {
          positive: parsed.matched_positive_signals,
          negative: parsed.matched_negative_signals
        },
        pointsAwarded,
        maxPoints,
        scoringExplanation,
        timestamp: new Date().toISOString()
      };
      saveTranscriptTurn(savedTurn);

      if (parsed.is_valid) {
        session.currentQuestionIndex = questionIndex + 1;
        saveSession(session);
      }
    }

    const isLastQuestion = campaign ? questionIndex >= campaign.questions.length - 1 : false;

    return NextResponse.json({
      success: true,
      questionId: activeQuestion.id,
      insightCategory: activeQuestion.insight_category || activeQuestion.category,
      rawInput,
      normalizedInput: normalizedText,
      normalizedText,
      appliedCorrections,
      isNormalized: appliedCorrections.length > 0,
      is_valid: parsed.is_valid,
      isValid: parsed.is_valid,
      points_awarded: pointsAwarded,
      pointsAwarded,
      max_points: maxPoints,
      maxPoints,
      scoring_explanation: scoringExplanation,
      scoringExplanation,
      assistant_reply: parsed.assistant_reply,
      aiResponseText: parsed.assistant_reply,
      validation_reason: parsed.validation_reason,
      digested_summary: parsed.digested_summary,
      extracted_entities: parsed.extracted_entities,
      sentiment_flag: parsed.sentiment_flag,
      matched_positive_signals: parsed.matched_positive_signals,
      matched_negative_signals: parsed.matched_negative_signals,
      turn: savedTurn,
      isLastQuestion: parsed.is_valid && isLastQuestion,
      nextQuestionIndex: parsed.is_valid ? questionIndex + 1 : questionIndex
    });
  } catch (error) {
    console.error("Error in /api/screen/turn:", error);
    return NextResponse.json(
      { error: "Failed to process screening turn." },
      { status: 500 }
    );
  }
}
