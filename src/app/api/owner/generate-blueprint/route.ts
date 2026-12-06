import { NextRequest, NextResponse } from "next/server";
import { callConfiguredAI } from "@/lib/ai-client";
import { getAuthenticatedUser } from "@/lib/admin-auth";

interface GenerateBlueprintRequest {
  domainCategory: string;
  audienceType: string;
  audienceBackground?: string;
  objective: string;
  insightCategoriesHint?: string[];
}

export async function POST(req: NextRequest) {
  try {
    const actor = await getAuthenticatedUser();
    if (!actor) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }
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

Return strictly a valid JSON object matching this exact structure:
{
  "title": "Clear concise screening campaign title",
  "agent_persona": {
    "name": "Alex",
    "tone": "Warm, professional, analytical",
    "greeting": "Personalized opening statement introducing the screening context."
  },
  "stage_1_gatekeeper": [
    {
      "id": "gate_1",
      "label": "Question text or criterion",
      "type": "boolean",
      "options": ["Yes", "No"],
      "hard_stop": true,
      "disqualify_reason": "Reason for disqualification if failed"
    }
  ],
  "insight_criteria": [
    {
      "id": "q1",
      "insight_category": "Domain Competence",
      "question": "Deep inquiry question testing practical experience",
      "validation_rule": "Candidate must name specific methodologies, tools, and tangible outcomes.",
      "positive_signals": ["Concrete metrics", "Hands-on implementation experience"],
      "negative_signals": ["Vague buzzwords", "No mention of real-world outcomes"]
    }
  ],
  "asr_normalization_pairs": [
    {
      "spoken_term": "common misheard speech term",
      "canonical_term": "accurate technical spelling"
    }
  ]
}

Rules:
1. Tailor the "agent_persona" tone and greeting to fit the "${domainCategory}" domain and "${audienceType}" audience naturally.
2. Design 3 to 4 "stage_1_gatekeeper" fields (using types: "select", "multi_select", "boolean", "numeric", or "regex_text") to verify that the participant matches the valid target audience.
3. Design 3 to 5 "insight_criteria" questions grouped into clear "insight_category" buckets${
      insightCategoriesHint.length > 0
        ? ` (incorporating these owner-requested categories: ${insightCategoriesHint.join(", ")})`
        : ""
    }.
4. Every question must include a strict "validation_rule" plus specific "positive_signals" and "negative_signals".
5. Provide 3 to 5 realistic "asr_normalization_pairs" (common voice-to-text misrecognitions or acronyms specific to "${domainCategory}").
6. Output ONLY JSON with no Markdown or text wrapping.
`;

    const prompt = `
Domain Category: ${domainCategory}
Target Audience: ${audienceType}
Audience Background Details: ${audienceBackground || "Not specified"}
Screening Objective: ${objective}
`;

    let generated: any = null;
    const universalResult = await callConfiguredAI(
      prompt,
      systemInstruction,
      undefined,
      undefined,
      actor.isSuperAdmin ? undefined : actor.id
    );
    if (universalResult?.text) {
      try {
        const cleaned = universalResult.text.replace(/```json/gi, "").replace(/```/g, "").trim();
        generated = JSON.parse(cleaned);
      } catch (err) {
        console.warn("Could not parse AI blueprint response, using structured fallback:", err);
      }
    }

    if (!generated || !generated.title || !generated.insight_criteria) {
      // Deterministic domain-grounded blueprint fallback
      generated = {
        title: `${domainCategory} Evaluation for ${audienceType}`,
        agent_persona: {
          name: "Jamie",
          tone: "Professional, attentive, and objective",
          greeting: `Welcome! Today we will evaluate key competencies in ${domainCategory} for ${audienceType}.`
        },
        stage_1_gatekeeper: [
          {
            id: "gate_1_experience",
            label: `Do you have at least 2 years of practical experience in ${domainCategory}?`,
            type: "boolean",
            options: ["Yes", "No"],
            hard_stop: true,
            disqualify_reason: `Minimum required practical experience in ${domainCategory} not met.`
          },
          {
            id: "gate_2_availability",
            label: "Are you available for full-time collaboration in the designated timezone?",
            type: "boolean",
            options: ["Yes", "No"],
            hard_stop: false
          }
        ],
        insight_criteria: [
          {
            id: "q1_core_architecture",
            insight_category: "Core Competency",
            question: `Describe a recent complex project or challenge you tackled within ${domainCategory}. What was your specific approach and the measured result?`,
            validation_rule: "Must detail specific methodologies, tools utilized, and quantifiable impact.",
            positive_signals: ["Mentions specific architecture or frameworks", "Quantified business or system impact", "Identified clear trade-offs"],
            negative_signals: ["Abstract theoretical talk without execution details", "Unable to describe specific tooling"]
          },
          {
            id: "q2_problem_solving",
            insight_category: "Problem Solving",
            question: `Tell us about an unexpected failure or major roadblock you encountered in this domain. How did you diagnose and resolve it?`,
            validation_rule: "Must explain the root-cause analysis steps and the mitigation strategy adopted.",
            positive_signals: ["Systematic debugging/troubleshooting", "Post-mortem and preventative measures"],
            negative_signals: ["Blaming teammates", "Vague resolution with no preventative measures"]
          },
          {
            id: "q3_leadership_alignment",
            insight_category: "Strategic Alignment",
            question: `How do you prioritize deliverables and maintain high standards when working with cross-functional stakeholders?`,
            validation_rule: "Must describe stakeholder management and delivery prioritization criteria.",
            positive_signals: ["Clear prioritization frameworks", "Proactive stakeholder communication"],
            negative_signals: ["Unclear prioritization", "Siloed execution"]
          }
        ],
        asr_normalization_pairs: [
          { spoken_term: "api", canonical_term: "API" },
          { spoken_term: "sequel", canonical_term: "SQL" },
          { spoken_term: "cube nettes", canonical_term: "Kubernetes" }
        ]
      };
    }

    // Convert array of ASR pairs into key-value dictionary for runtime use
    const asr_normalization_map: Record<string, string> = {};
    for (const pair of generated.asr_normalization_pairs || []) {
      if (pair.spoken_term && pair.canonical_term) {
        asr_normalization_map[pair.spoken_term] = pair.canonical_term;
      }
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
