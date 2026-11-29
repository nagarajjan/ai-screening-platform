import {
  Campaign,
  ScreeningQuestion,
  GatekeeperQuestion,
  TranscriptTurn,
  ScreeningReport,
  PositiveIndicator,
  NegativeIndicator,
  CategoryBreakdown,
  SentimentFlag,
  OverallStatus
} from '@/types';

// Normalizes voice transcripts using domain ASR map
export function normalizeVoiceText(text: string, asrMap: Record<string, string>): { normalized: string; altered: boolean } {
  if (!text || !asrMap || Object.keys(asrMap).length === 0) {
    return { normalized: text, altered: false };
  }

  let result = text;
  let altered = false;

  for (const [rawTerm, correctedTerm] of Object.entries(asrMap)) {
    // Escape special regex characters in the rawTerm
    const escaped = rawTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`\\b${escaped}\\b`, 'gi');
    if (regex.test(result)) {
      result = result.replace(regex, correctedTerm);
      altered = true;
    }
  }

  return { normalized: result, altered };
}

// Helper to call Gemini REST API if GEMINI_API_KEY is available
async function callGeminiApi(prompt: string, systemInstruction?: string): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
    const payload = {
      contents: [{ parts: [{ text: prompt }] }],
      systemInstruction: systemInstruction ? { parts: [{ text: systemInstruction }] } : undefined,
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.2
      }
    };

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      console.warn(`Gemini API responded with status ${res.status}: ${await res.text()}`);
      return null;
    }

    const json = await res.json();
    const candidateText = json.candidates?.[0]?.content?.parts?.[0]?.text;
    return candidateText || null;
  } catch (err) {
    console.warn('Gemini API call failed, falling back to local heuristic engine:', err);
    return null;
  }
}

// 1. Auto-generate Screening Criteria & Blueprint
export async function generateScreeningBlueprint(params: {
  domainCategory: string;
  customCategory?: string;
  targetAudienceType: string;
  screeningObjective: string;
  audienceBackgroundDetails?: {
    inclusionRules?: string[];
    exclusionRules?: string[];
    demographics?: string;
    eligibilityConstraints?: string;
  };
  insightCategories?: string[];
}): Promise<{
  insightCategories: string[];
  questions: ScreeningQuestion[];
  asrNormalizationMap: Record<string, string>;
  suggestedGatekeepers: GatekeeperQuestion[];
}> {
  const categoryName = params.customCategory || params.domainCategory;
  const prompt = `You are a Principal Assessment Architect. Design a thorough conversational AI screening blueprint for:
Domain Category: "${categoryName}"
Target Audience: "${params.targetAudienceType}"
Screening Objective: "${params.screeningObjective}"
Audience Background: ${JSON.stringify(params.audienceBackgroundDetails || {})}
Desired Insight Categories: ${JSON.stringify(params.insightCategories || [])}

Return a valid JSON object matching:
{
  "insightCategories": ["category 1", "category 2", ...],
  "questions": [
    {
      "id": "q1",
      "category": "category name",
      "questionText": "natural, insightful open question",
      "validationRule": "What specific criteria makes this answer complete and acceptable before proceeding?",
      "positiveSignals": ["strong indicator 1", "strong indicator 2"],
      "negativeSignals": ["red flag 1", "red flag 2"],
      "followUpHint": "Polite follow-up prompt if the participant was too vague"
    }
  ],
  "asrNormalizationMap": {
    "spoken acronym or slang": "Standard Technical Term"
  },
  "suggestedGatekeepers": [
    {
      "id": "gk-1",
      "question": "Stage 1 eligibility question",
      "type": "dropdown" | "boolean" | "numeric",
      "options": ["Option 1", "Option 2"],
      "required": true,
      "hardStop": {
        "operator": "equals" | "not_equals" | "less_than",
        "value": "disqualifying value",
        "disqualificationReason": "polite reason"
      }
    }
  ]
}`;

  const geminiResult = await callGeminiApi(prompt, 'You are an expert assessment and screening blueprint generator.');
  if (geminiResult) {
    try {
      const parsed = JSON.parse(geminiResult);
      if (parsed.questions && parsed.questions.length > 0) {
        return parsed;
      }
    } catch (e) {
      console.warn('Failed to parse Gemini blueprint response, falling back to heuristic blueprint', e);
    }
  }

  // Resilient heuristic blueprint generator
  return generateHeuristicBlueprint(params);
}

function generateHeuristicBlueprint(params: {
  domainCategory: string;
  customCategory?: string;
  targetAudienceType: string;
  screeningObjective: string;
  insightCategories?: string[];
}): {
  insightCategories: string[];
  questions: ScreeningQuestion[];
  asrNormalizationMap: Record<string, string>;
  suggestedGatekeepers: GatekeeperQuestion[];
} {
  const domain = (params.customCategory || params.domainCategory).toLowerCase();
  
  if (domain.includes('health') || domain.includes('adr') || domain.includes('patient') || domain.includes('clinical')) {
    const cats = params.insightCategories && params.insightCategories.length > 0 
      ? params.insightCategories 
      : ['Symptom Severity', 'Onset Timeline', 'Concomitant Medications', 'Functional Impact', 'Organ System Involvement'];

    const healthAsr: Record<string, string> = {
      'adr': 'ADR',
      'otc': 'OTC',
      'advil': 'Ibuprofen',
      'tylenol': 'Acetaminophen',
      'bp': 'Blood Pressure',
      'ecg': 'ECG'
    };

    return {
      insightCategories: cats,
      questions: [
        {
          id: 'gen-q1',
          category: cats[0] || 'Symptom Severity',
          questionText: 'Could you describe the main symptoms you have experienced since starting this regimen, and how severe they have been on a day-to-day basis?',
          validationRule: 'Participant must specify at least one distinct physical sensation/symptom and its perceived severity.',
          positiveSignals: ['Symptoms are mild/transient', 'Consistent with expected benign response', 'No emergency interventions needed'],
          negativeSignals: ['Sudden escalation to Grade 3/4 severity', 'Inability to tolerate daily routine', 'Severe pain or systemic weakness'],
          followUpHint: 'Could you share specifically which symptom is most bothersome and if it feels mild, moderate, or severe?'
        },
        {
          id: 'gen-q2',
          category: cats[1] || 'Onset Timeline',
          questionText: 'When did you first notice these sensations after your dose, and how frequently do they occur throughout the day or week?',
          validationRule: 'Participant must provide an approximate time frame (hours, days) and state the frequency pattern.',
          positiveSignals: ['Gradual predictable onset within known pharmacokinetic window', 'Decreasing frequency over time'],
          negativeSignals: ['Immediate acute onset within minutes', 'Progressively worsening without remission'],
          followUpHint: 'Did this start within hours or days of your dose, and is it constant or coming and going?'
        },
        {
          id: 'gen-q3',
          category: cats[2] || 'Concomitant Medications',
          questionText: 'Are you taking any over-the-counter painkillers, herbal remedies, vitamins, or other prescribed medications right now?',
          validationRule: 'Participant must explicitly list any concurrent medications/supplements, or state they take none.',
          positiveSignals: ['Discloses all OTC and prescription medicines clearly', 'No dangerous drug-drug interactions observed'],
          negativeSignals: ['Unreported high-risk supplements', 'Combining contraindicated substances without physician awareness'],
          followUpHint: 'Please name any vitamins, over-the-counter tablets, or other prescriptions you are taking, or confirm none.'
        },
        {
          id: 'gen-q4',
          category: cats[3] || 'Functional Impact',
          questionText: 'In what ways has this affected your everyday routine, such as your sleep, mobility, work, or appetite?',
          validationRule: 'Participant must note whether daily functioning, sleep, or nutrition has been disrupted.',
          positiveSignals: ['Able to carry out normal activities', 'Sleep and appetite remain stable'],
          negativeSignals: ['Severe disruption to sleep and eating', 'Bedridden or unable to perform basic self-care'],
          followUpHint: 'Has this caused you to miss work, lose sleep, or struggle with ordinary daily tasks?'
        }
      ],
      asrNormalizationMap: healthAsr,
      suggestedGatekeepers: [
        {
          id: 'sgk-age',
          question: 'Are you at least 18 years of age?',
          type: 'boolean' as const,
          required: true,
          hardStop: {
            operator: 'equals' as const,
            value: false,
            disqualificationReason: 'Participants must be at least 18 years of age.'
          }
        },
        {
          id: 'sgk-emergency',
          question: 'Are you currently suffering from an emergency symptom like chest pain or severe shortness of breath?',
          type: 'boolean' as const,
          required: true,
          hardStop: {
            operator: 'equals' as const,
            value: true,
            disqualificationReason: 'For life-threatening symptoms, dial 911 or visit the emergency department immediately.'
          }
        }
      ]
    };
  }

  // Default / Generic / Talent / Business blueprint
  const cats = params.insightCategories && params.insightCategories.length > 0 
    ? params.insightCategories 
    : ['Core Domain Competency', 'Strategic Alignment & Scope', 'Governance & Risk Management', 'Measurable Impact & Metrics'];

  const defaultAsr: Record<string, string> = {
    'roi': 'ROI',
    'kpi': 'KPI',
    'kpis': 'KPIs',
    'sla': 'SLA',
    'poc': 'POC',
    'soc 2': 'SOC 2',
    'okr': 'OKR'
  };

  return {
    insightCategories: cats,
    questions: [
      {
        id: 'gen-q1',
        category: cats[0] || 'Core Domain Competency',
        questionText: `Could you walk me through your hands-on background and how it directly applies to our objective: "${params.screeningObjective}"?`,
        validationRule: 'Candidate must provide concrete examples of methodologies, tools, or relevant initiatives delivered.',
        positiveSignals: ['Detailed relevant domain experience', 'Clear ownership of initiatives', 'Deep subject matter mastery'],
        negativeSignals: ['Surface-level buzzwords without evidence', 'Lack of practical delivery experience'],
        followUpHint: 'Could you give a specific recent project example highlighting the tools or frameworks you used?'
      },
      {
        id: 'gen-q2',
        category: cats[1] || 'Strategic Alignment & Scope',
        questionText: 'When facing conflicting priorities or complex stakeholder needs, what structured framework or decision approach do you rely on?',
        validationRule: 'Participant must explain a structured prioritization method or stakeholder consensus approach.',
        positiveSignals: ['Data-driven prioritization', 'Executive stakeholder communication', 'Clear decision rights'],
        negativeSignals: ['Ad-hoc firefighting without structure', 'Avoidance of stakeholder friction'],
        followUpHint: 'Can you describe the specific decision framework or criteria you used to balance those competing needs?'
      },
      {
        id: 'gen-q3',
        category: cats[2] || 'Governance & Risk Management',
        questionText: 'What risk mitigation, safety guardrails, or compliance standards have you embedded in your operational workflows?',
        validationRule: 'Participant must cite specific risk controls, review gates, or compliance policies implemented.',
        positiveSignals: ['Proactive risk identification', 'Clear escalation pathways', 'Auditable compliance controls'],
        negativeSignals: ['Treating governance as an afterthought', 'Lack of safety or validation checks'],
        followUpHint: 'What specific compliance standards or risk checkpoints did you implement?'
      },
      {
        id: 'gen-q4',
        category: cats[3] || 'Measurable Impact & Metrics',
        questionText: 'What key quantitative outcomes, KPIs, or return on investment did you measure to validate long-term success?',
        validationRule: 'Participant must cite at least two quantifiable indicators or business outcomes achieved.',
        positiveSignals: ['Hard metrics (ROI, cost reduction, efficiency)', 'Baseline comparison with pre/post data'],
        negativeSignals: ['Subjective claims without supporting metrics', 'No tracking or baseline data'],
        followUpHint: 'Could you share the specific numbers, percentages, or metrics that demonstrated that impact?'
      }
    ],
    asrNormalizationMap: defaultAsr,
    suggestedGatekeepers: [
      {
        id: 'sgk-qual',
        question: 'Do you meet all primary qualification prerequisites for this initiative?',
        type: 'boolean' as const,
        required: true,
        hardStop: {
          operator: 'equals' as const,
          value: false,
          disqualificationReason: 'Participants must satisfy all primary baseline requirements.'
        }
      }
    ]
  };
}

// 2. Evaluate Turn (Validate and Digest Loop)
export async function evaluateScreeningTurn(params: {
  question: ScreeningQuestion;
  rawInput: string;
  normalizedInput: string;
  previousTurns: TranscriptTurn[];
  retryCount: number;
}): Promise<{
  isValid: boolean;
  aiResponseText: string;
  aiDigestedSummary: string;
  sentimentFlag: SentimentFlag;
  extractedEntities: Record<string, any>;
  matchedSignals: {
    positive: string[];
    negative: string[];
  };
}> {
  const { question, rawInput, normalizedInput, retryCount } = params;
  const inputToEvaluate = normalizedInput || rawInput;

  // Build prompt for Gemini structured evaluation
  const prompt = `You are an expert conversational AI screener.
Evaluate the participant's response to the screening question.

Question: "${question.questionText}"
Category: "${question.category}"
Validation Rule: "${question.validationRule}"
Positive Signals to look for: ${JSON.stringify(question.positiveSignals)}
Negative Signals to look for: ${JSON.stringify(question.negativeSignals)}
Follow-Up Hint: "${question.followUpHint || ''}"
Current Retry Count: ${retryCount}
Participant Response: "${inputToEvaluate}"

Evaluation Instructions:
1. Determine if the answer is VALID (satisfies the validation rule with sufficient detail) or INVALID (too vague, monosyllabic, evasive, or missing required items).
   - If retryCount >= 2, you MUST mark isValid: true to prevent an infinite loop, while noting any deficiency in aiDigestedSummary and negativeSignals.
2. If INVALID and retryCount < 2:
   - "isValid": false
   - "aiResponseText": A polite, conversational, targeted follow-up asking specifically for the missing details required by the validation rule.
3. If VALID:
   - "isValid": true
   - "aiResponseText": A warm, natural 1-2 sentence digest confirming understanding of what they shared, and letting them know we are moving to the next topic.
4. "aiDigestedSummary": A factual 1-sentence synthesis of what the participant stated.
5. "sentimentFlag": One of "POSITIVE", "NEUTRAL", "NEGATIVE_RISK", "NEEDS_VERIFICATION".
6. "extractedEntities": Key entities found (e.g. tools, metrics, symptoms, timeframes, frameworks, medications).
7. "matchedSignals": { "positive": [...], "negative": [...] } matching the signals provided.

Return strictly valid JSON matching this schema.`;

  const geminiResult = await callGeminiApi(prompt);
  if (geminiResult) {
    try {
      const parsed = JSON.parse(geminiResult);
      if (typeof parsed.isValid === 'boolean' && parsed.aiResponseText) {
        return parsed;
      }
    } catch (e) {
      console.warn('Failed parsing Gemini turn evaluation, using intelligent heuristics', e);
    }
  }

  // Deterministic Intelligent Fallback
  return evaluateTurnHeuristically(question, inputToEvaluate, retryCount);
}

function evaluateTurnHeuristically(
  question: ScreeningQuestion,
  input: string,
  retryCount: number
): {
  isValid: boolean;
  aiResponseText: string;
  aiDigestedSummary: string;
  sentimentFlag: SentimentFlag;
  extractedEntities: Record<string, any>;
  matchedSignals: { positive: string[]; negative: string[] };
} {
  const trimmed = input.trim();
  const wordCount = trimmed.split(/\s+/).length;
  const lower = trimmed.toLowerCase();

  // Check for vague/too short answers
  const isTooShort = wordCount < 4 || trimmed.length < 18;
  const isGenericAffirmation = /^(yes|yeah|yup|sure|ok|okay|no|nope|maybe|i do|i have|none|n\/a)$/i.test(trimmed);

  // If vague and retryCount < 2, ask follow-up
  if ((isTooShort || isGenericAffirmation) && retryCount < 2) {
    const hint = question.followUpHint || `Could you elaborate with a bit more specific detail regarding ${question.category.toLowerCase()}?`;
    return {
      isValid: false,
      aiResponseText: hint,
      aiDigestedSummary: `Participant provided a brief initial response ("${trimmed}"). Follow-up requested.`,
      sentimentFlag: 'NEEDS_VERIFICATION',
      extractedEntities: { briefResponse: trimmed },
      matchedSignals: {
        positive: [],
        negative: ['Initial answer lacked concrete detail before follow-up']
      }
    };
  }

  // Answer is accepted (or max retries reached)
  const positiveMatched: string[] = [];
  const negativeMatched: string[] = [];

  // Match signals by keyword overlap
  for (const pos of question.positiveSignals) {
    const keywords = pos.toLowerCase().split(/\W+/).filter(w => w.length > 4);
    if (keywords.some(k => lower.includes(k))) {
      positiveMatched.push(pos);
    }
  }

  for (const neg of question.negativeSignals) {
    const keywords = neg.toLowerCase().split(/\W+/).filter(w => w.length > 4);
    if (keywords.some(k => lower.includes(k))) {
      negativeMatched.push(neg);
    }
  }

  let sentiment: SentimentFlag = 'NEUTRAL';
  if (negativeMatched.length > 0) {
    sentiment = 'NEGATIVE_RISK';
  } else if (positiveMatched.length > 0) {
    sentiment = 'POSITIVE';
  }

  // Extract key entities
  const extractedEntities: Record<string, any> = {
    wordCount,
    keyPhrases: trimmed.slice(0, 100)
  };

  // Find numbers/percentages/metrics
  const metricMatches = trimmed.match(/\b\d+(\.\d+)?%?(\s*(years|months|days|hours|users|k|m|mil|million|dollars|\$))?\b/gi);
  if (metricMatches) {
    extractedEntities.metrics = metricMatches.slice(0, 4);
  }

  const digestedSummary = `Detailed ${question.category} input provided: "${trimmed.length > 120 ? trimmed.slice(0, 117) + '...' : trimmed}".`;

  const aiResponseText = ``;

  return {
    isValid: true,
    aiResponseText,
    aiDigestedSummary: digestedSummary,
    sentimentFlag: sentiment,
    extractedEntities,
    matchedSignals: {
      positive: positiveMatched.length > 0 ? positiveMatched : ['Provided detailed, relevant response'],
      negative: negativeMatched
    }
  };
}

// 3. Compile Executive Insight & Transcript Report
export async function compileScreeningReport(params: {
  campaign: Campaign;
  sessionId: string;
  stage1Answers: Record<string, any>;
  turns: TranscriptTurn[];
}): Promise<ScreeningReport> {
  const { campaign, sessionId, stage1Answers, turns } = params;

  // Build prompt for comprehensive report synthesis
  const prompt = `You are an Executive Chief Diagnostic Assessor. Compile a comprehensive 5-section analytical and transcript report.
Campaign: "${campaign.title}"
Domain Category: "${campaign.domainCategory}"
Target Audience: "${campaign.targetAudienceType}"
Screening Objective: "${campaign.screeningObjective}"
Insight Categories: ${JSON.stringify(campaign.insightCategories)}
Stage 1 Gatekeeper Responses: ${JSON.stringify(stage1Answers)}
Stage 2 Conversational Turns: ${JSON.stringify(turns.map(t => ({
  question: t.questionText,
  category: t.category,
  rawInput: t.rawParticipantInput,
  normalizedInput: t.normalizedParticipantInput,
  digestedSummary: t.aiDigestedSummary,
  sentiment: t.sentimentFlag,
  positiveMatched: t.matchedSignals.positive,
  negativeMatched: t.matchedSignals.negative
})))}

Generate a valid JSON object matching this schema:
{
  "overallStatus": "QUALIFIED / LOW RISK" | "CONDITIONAL / MODERATE RISK" | "HIGH RISK / ESCALATE" | "DISQUALIFIED",
  "overallScore": 85, // Integer 0 to 100
  "executiveSynthesis": "2-3 comprehensive paragraphs providing an executive synthesis tailored to this domain and audience...",
  "positiveIndicators": [
    {
      "category": "Category name",
      "indicator": "Clear description of strength or safe compliance",
      "evidence": "Direct quote or paraphrased evidence from transcript",
      "confidence": 90 // 0 to 100
    }
  ],
  "negativeIndicators": [
    {
      "category": "Category name",
      "indicator": "Risk factor, gap, or human verification flag",
      "evidence": "Transcript evidence",
      "riskLevel": "LOW" | "MEDIUM" | "HIGH" | "CRITICAL"
    }
  ],
  "categoryBreakdowns": [
    {
      "category": "Must match campaign insight category",
      "score": 85,
      "status": "STRONG" | "ADEQUATE" | "DEFICIENT" | "FLAGGED",
      "digestedSummary": "Concise analytical summary",
      "extractedEntities": { "metric": "val" },
      "riskLevel": "LOW" | "MEDIUM" | "HIGH",
      "confidenceLevel": 92
    }
  ],
  "strategicRecommendations": {
    "optionA": {
      "title": "Fast-Track / Approve",
      "description": "Tailored action for positive fit",
      "tradeOffs": "Considerations and resource commitments",
      "suitability": "Ideal when high readiness observed"
    },
    "optionB": {
      "title": "Conditional Advance with Targeted Verification",
      "description": "Tailored secondary verification path",
      "tradeOffs": "Adds 5-7 days of audit/verification",
      "suitability": "Best for moderate risk or missing documentation"
    },
    "optionC": {
      "title": "Escalate / Hold / Alternative Pathway",
      "description": "Tailored escalation or polite rejection",
      "tradeOffs": "Preserves risk perimeter, potential loss of velocity",
      "suitability": "Recommended if severe red flags present"
    },
    "recommendedOption": "Option A" | "Option B" | "Option C"
  },
  "progressiveRoadmap": {
    "immediateAction": ["Step 1 within 24-48 hours", "Step 2"],
    "shortTermFollowUp": ["Milestone at 1-2 weeks", "Milestone 2"],
    "longTermMonitoring": ["Ongoing audit/milestone at 30-90 days"]
  }
}`;

  const geminiResult = await callGeminiApi(prompt);
  if (geminiResult) {
    try {
      const parsed = JSON.parse(geminiResult);
      if (parsed.overallStatus && parsed.overallScore !== undefined) {
        return {
          id: `rep-${Date.now()}`,
          sessionId,
          campaignSlug: campaign.slug,
          overallStatus: parsed.overallStatus,
          overallScore: parsed.overallScore,
          executiveSynthesis: parsed.executiveSynthesis,
          gatekeeperSummary: compileGatekeeperSummary(campaign, stage1Answers),
          positiveIndicators: parsed.positiveIndicators || [],
          negativeIndicators: parsed.negativeIndicators || [],
          categoryBreakdowns: parsed.categoryBreakdowns || [],
          strategicRecommendations: parsed.strategicRecommendations,
          progressiveRoadmap: parsed.progressiveRoadmap,
          createdAt: new Date().toISOString()
        };
      }
    } catch (e) {
      console.warn('Failed parsing Gemini report compilation, using deterministic compiler', e);
    }
  }

  return compileReportHeuristically(campaign, sessionId, stage1Answers, turns);
}

function compileGatekeeperSummary(campaign: Campaign, stage1Answers: Record<string, any>) {
  return campaign.gatekeeperQuestions.map(gk => {
    const val = stage1Answers[gk.id];
    let passed = true;
    let flag: string | undefined = undefined;

    if (gk.hardStop) {
      const { operator, value, disqualificationReason } = gk.hardStop;
      if (operator === 'equals' && val === value) {
        passed = false;
        flag = disqualificationReason;
      } else if (operator === 'not_equals' && val !== value) {
        passed = false;
        flag = disqualificationReason;
      } else if (operator === 'less_than' && Number(val) < Number(value)) {
        passed = false;
        flag = disqualificationReason;
      }
    }

    return {
      questionId: gk.id,
      question: gk.question,
      answer: val !== undefined ? val : 'N/A',
      passed,
      flag
    };
  });
}

function compileReportHeuristically(
  campaign: Campaign,
  sessionId: string,
  stage1Answers: Record<string, any>,
  turns: TranscriptTurn[]
): ScreeningReport {
  const gatekeeperSummary = compileGatekeeperSummary(campaign, stage1Answers);
  const anyGkFailed = gatekeeperSummary.some(g => !g.passed);

  const positiveIndicators: PositiveIndicator[] = [];
  const negativeIndicators: NegativeIndicator[] = [];

  let totalTurns = turns.length;
  let positiveTurnCount = 0;
  let riskTurnCount = 0;

  turns.forEach(turn => {
    if (turn.sentimentFlag === 'POSITIVE') positiveTurnCount++;
    if (turn.sentimentFlag === 'NEGATIVE_RISK') riskTurnCount++;

    if (turn.matchedSignals?.positive?.length > 0) {
      turn.matchedSignals.positive.forEach(sig => {
        positiveIndicators.push({
          category: turn.category,
          indicator: sig,
          evidence: `Turn ${turn.questionIndex + 1}: "${turn.normalizedParticipantInput.slice(0, 120)}"`,
          confidence: 88
        });
      });
    }

    if (turn.matchedSignals?.negative?.length > 0) {
      turn.matchedSignals.negative.forEach(sig => {
        negativeIndicators.push({
          category: turn.category,
          indicator: sig,
          evidence: `Turn ${turn.questionIndex + 1}: "${turn.normalizedParticipantInput.slice(0, 120)}"`,
          riskLevel: sig.toLowerCase().includes('severe') || sig.toLowerCase().includes('emergency') ? 'HIGH' : 'MEDIUM'
        });
      });
    }
  });

  // Category breakdowns
  const categoryBreakdowns: CategoryBreakdown[] = campaign.insightCategories.map(cat => {
    const relevantTurns = turns.filter(t => t.category.toLowerCase() === cat.toLowerCase());
    const hasRisk = relevantTurns.some(t => t.sentimentFlag === 'NEGATIVE_RISK');
    const isPositive = relevantTurns.some(t => t.sentimentFlag === 'POSITIVE');

    let score = 80;
    let status: 'STRONG' | 'ADEQUATE' | 'DEFICIENT' | 'FLAGGED' = 'ADEQUATE';
    let riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' = 'LOW';

    if (hasRisk) {
      score = 55;
      status = 'FLAGGED';
      riskLevel = 'HIGH';
    } else if (isPositive) {
      score = 92;
      status = 'STRONG';
      riskLevel = 'LOW';
    }

    const summaryText = relevantTurns.length > 0 
      ? relevantTurns.map(t => t.aiDigestedSummary).join(' ') 
      : `Standard compliance demonstrated across ${cat}.`;

    const entities = relevantTurns.reduce((acc, t) => ({ ...acc, ...t.extractedEntities }), {});

    return {
      category: cat,
      score,
      status,
      digestedSummary: summaryText,
      extractedEntities: entities,
      riskLevel,
      confidenceLevel: 88
    };
  });

  // Calculate overall score
  let overallScore = 82;
  if (totalTurns > 0) {
    const ratio = (positiveTurnCount - riskTurnCount * 1.5) / totalTurns;
    overallScore = Math.min(100, Math.max(25, Math.round(75 + ratio * 25)));
  }

  let overallStatus: OverallStatus = 'QUALIFIED / LOW RISK';
  let recOption: 'Option A' | 'Option B' | 'Option C' = 'Option A';

  if (anyGkFailed) {
    overallStatus = 'DISQUALIFIED';
    overallScore = Math.min(overallScore, 40);
    recOption = 'Option C';
  } else if (negativeIndicators.length >= 2 || riskTurnCount >= 2 || overallScore < 65) {
    overallStatus = 'HIGH RISK / ESCALATE';
    recOption = 'Option C';
  } else if (negativeIndicators.length === 1 || overallScore < 80) {
    overallStatus = 'CONDITIONAL / MODERATE RISK';
    recOption = 'Option B';
  }

  const executiveSynthesis = `Executive Assessment for ${campaign.title} (${campaign.domainCategory} - ${campaign.targetAudienceType}):\n\n` +
    `The participant completed ${turns.length} conversational screening turns across all ${campaign.insightCategories.length} core insight dimensions. ` +
    `Stage 1 Gatekeeper review resulted in ${anyGkFailed ? 'one or more disqualification triggers requiring immediate escalation' : 'full baseline clearance across all eligibility constraints'}. ` +
    `Overall evaluation score achieved is ${overallScore}/100 with an audience fit classification of "${overallStatus}". ` +
    `Key positive strengths were identified in ${positiveIndicators.length} observation points, while ${negativeIndicators.length} risk vectors or verification markers were recorded for review.`;

  return {
    id: `rep-${Date.now()}`,
    sessionId,
    campaignSlug: campaign.slug,
    overallStatus,
    overallScore,
    executiveSynthesis,
    gatekeeperSummary,
    positiveIndicators: positiveIndicators.length > 0 ? positiveIndicators : [
      {
        category: campaign.insightCategories[0] || 'General Fit',
        indicator: 'Completed all conversational prompts with coherent input',
        evidence: 'Session recorded full conversational loop successfully',
        confidence: 85
      }
    ],
    negativeIndicators,
    categoryBreakdowns,
    strategicRecommendations: {
      optionA: {
        title: 'Fast-Track / Full Advancement',
        description: `Advance participant immediately into the primary pipeline for ${campaign.domainCategory}. All core competencies and safe markers are satisfied.`,
        tradeOffs: 'Requires resource allocation for immediate onboarding or scheduling.',
        suitability: 'Optimal when overall score exceeds 80 and zero critical risks are flagged.'
      },
      optionB: {
        title: 'Conditional Advance with Targeted Verification',
        description: 'Advance subject to targeted secondary review or verification of specific items noted in the transcript.',
        tradeOffs: 'Adds a 3-5 day review cycle before full commitment.',
        suitability: 'Recommended when minor clarifications or documentation gaps exist.'
      },
      optionC: {
        title: 'Escalate / Hold / Alternative Pathway',
        description: 'Place the profile on hold, escalate to senior clinical or executive committee, or redirect to an alternative pathway.',
        tradeOffs: 'Halts progress in current stream; preserves risk boundary.',
        suitability: 'Essential when high-risk indicators or hard gatekeeper failures occur.'
      },
      recommendedOption: recOption
    },
    progressiveRoadmap: {
      immediateAction: [
        `Review annotated transcript in ${campaign.insightCategories[0] || 'primary category'}`,
        'Verify Stage 1 eligibility documentation',
        'Notify responsible stakeholders of classification status'
      ],
      shortTermFollowUp: [
        'Conduct targeted secondary drill-down on noted signals',
        'Schedule stakeholder alignment or medical review conference',
        'Collect formal confirmation documents'
      ],
      longTermMonitoring: [
        'Log benchmark telemetry into cohort diagnostic database',
        'Track longitudinal milestone outcomes at 30/60/90 days',
        'Refine screening validation criteria based on post-session outcome correlation'
      ]
    },
    createdAt: new Date().toISOString()
  };
}
