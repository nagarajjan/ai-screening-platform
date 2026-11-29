import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

interface GenerateBlueprintRequest {
  domainCategory: string;
  audienceType: string;
  audienceBackground?: string;
  objective: string;
  insightCategoriesHint?: string[];
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as GenerateBlueprintRequest;
    const {
      domainCategory,
      audienceType,
      audienceBackground = "",
      objective,
      insightCategoriesHint = [],
    } = body;

    if (!domainCategory || !audienceType || !objective) {
      return NextResponse.json(
        {
          error:
            "domainCategory, audienceType, and objective are required fields.",
        },
        { status: 400 }
      );
    }

    const systemInstruction = `
You are an expert Screening Blueprint Architect. Given a Domain Category, Target Audience, Audience Background, and Screening Objective, design a complete, production-ready two-stage screening configuration.

Rules:
1. Tailor the "agent_persona" tone and greeting to fit the "${domainCategory}" domain and "${audienceType}" audience naturally.
2. Design 3 to 5 "stage_1_gatekeeper" fields (using types: "select", "multi_select", "boolean", "numeric", or "regex_text") to verify that the participant matches the valid target audience. Include "hard_stop: true" only on strict eligibility criteria.
3. Design 4 to 6 "insight_criteria" questions grouped into clear "insight_category" buckets${
      insightCategoriesHint.length > 0
        ? ` (incorporating these owner-requested categories: ${insightCategoriesHint.join(", ")})`
        : ""
    }.
4. Every question must include a strict "validation_rule" (what details must be present before advancing), plus specific "positive_signals" and "negative_signals".
5. Provide 4 to 6 realistic "asr_normalization_pairs" (common voice-to-text misrecognitions or acronyms specific to "${domainCategory}").
`;

    const prompt = `
Domain Category: ${domainCategory}
Target Audience: ${audienceType}
Audience Background Details: ${audienceBackground || "Not specified"}
Screening Objective: ${objective}
`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-pro",
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            agent_persona: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                tone: { type: Type.STRING },
                greeting: { type: Type.STRING },
              },
              required: ["name", "tone", "greeting"],
            },
            stage_1_gatekeeper: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  label: { type: Type.STRING },
                  type: {
                    type: Type.STRING,
                    enum: [
                      "select",
                      "multi_select",
                      "boolean",
                      "numeric",
                      "regex_text",
                    ],
                  },
                  options: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  placeholder: { type: Type.STRING },
                  hard_stop: { type: Type.BOOLEAN },
                  disqualify_reason: { type: Type.STRING },
                },
                required: ["id", "label", "type", "hard_stop"],
              },
            },
            insight_criteria: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  insight_category: { type: Type.STRING },
                  question: { type: Type.STRING },
                  validation_rule: { type: Type.STRING },
                  positive_signals: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  negative_signals: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                },
                required: [
                  "id",
                  "insight_category",
                  "question",
                  "validation_rule",
                  "positive_signals",
                  "negative_signals",
                ],
              },
            },
            asr_normalization_pairs: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  spoken_term: { type: Type.STRING },
                  canonical_term: { type: Type.STRING },
                },
                required: ["spoken_term", "canonical_term"],
              },
            },
          },
          required: [
            "title",
            "agent_persona",
            "stage_1_gatekeeper",
            "insight_criteria",
            "asr_normalization_pairs",
          ],
        },
      },
    });

    const generated = JSON.parse(response.text || "{}");

    // Convert array of ASR pairs into key-value dictionary for runtime use
    const asr_normalization_map: Record<string, string> = {};
    for (const pair of generated.asr_normalization_pairs || []) {
      asr_normalization_map[pair.spoken_term] = pair.canonical_term;
    }

    return NextResponse.json({
      domain_category: domainCategory,
      audience_type: audienceType,
      audience_background: audienceBackground,
      objective,
      ...generated,
      asr_normalization_map,
    });
  } catch (error) {
    console.error("Error generating blueprint:", error);
    return NextResponse.json(
      { error: "Failed to auto-generate screening blueprint." },
      { status: 500 }
    );
  }
}
