# 📋 Production Templates & Schemas

This document provides reusable templates, JSON schemas, rubric definitions, and system prompts for expanding the AI Screening & Diagnostic Platform.

---

## 1. Campaign Blueprint JSON Template

Use this template to create or import custom screening campaigns in `data/campaigns.json`.

```json
{
  "id": "enterprise-ai-leader-2026",
  "slug": "ai-adoption-leader-2026",
  "title": "VP of Enterprise AI Adoption & Transformation",
  "domain_category": "Enterprise AI & Digital Transformation",
  "target_audience": "Senior Executives & Digital Transformation Leaders",
  "tone_persona": "Executive, Strategic & Inquisitive",
  "stage_1_gatekeeper": {
    "required_experience_years": 8,
    "mandatory_qualifications": [
      "Led cross-functional AI/ML product deployments",
      "Managed AI budget exceeding $2M",
      "Executive stakeholder steering committee leadership"
    ]
  },
  "insight_criteria": [
    {
      "name": "Strategic Vision & ROI Realization",
      "weight": 0.35,
      "description": "Ability to link generative AI initiatives to measurable top-line revenue or operational efficiency."
    },
    {
      "name": "Governance, Ethics & Risk Mitigation",
      "weight": 0.30,
      "description": "Robust understanding of AI risk, data security, IP infringement, and compliance frameworks (NIST/EU AI Act)."
    },
    {
      "name": "Change Management & Organizational Culture",
      "weight": 0.35,
      "description": "Techniques for overcoming internal employee inertia, reskilling talent, and fostering an experimentation mindset."
    }
  ],
  "questions": [
    {
      "id": "q1",
      "stage": 1,
      "title": "Strategic Prioritization & Business Value",
      "questionText": "Can you share a specific scenario where you evaluated multiple prospective AI initiatives and selected one for production deployment? How did you quantify expected business value and build stakeholder consensus?",
      "rubric": {
        "maxPoints": 10,
        "criteria": "Articulates clear financial metrics (ROI, CAGR, cost reduction) and stakeholder alignment methods.",
        "positiveSignals": ["Named quantitative KPIs", "Addressed cross-functional alignment", "Iterative pilot approach"],
        "redFlags": ["Vague buzzwords without metrics", "Ignored cost of compute/infrastructure", "No stakeholder buy-in strategy"]
      }
    },
    {
      "id": "q2",
      "stage": 2,
      "title": "AI Risk, Governance & Model Safety",
      "questionText": "What governance frameworks and guardrails have you instituted to mitigate hallucinations, data leakage, and compliance risks across customer-facing or internal enterprise AI models?",
      "rubric": {
        "maxPoints": 10,
        "criteria": "Evaluates defensive architecture, compliance awareness, and human-in-the-loop validation.",
        "positiveSignals": ["Guardrails framework", "Data residency & privacy awareness", "Continuous red-teaming"],
        "redFlags": ["Claims models never hallucinate", "Zero audit trail logging", "No human-in-the-loop"]
      }
    },
    {
      "id": "q3",
      "stage": 3,
      "title": "Overcoming Organizational Resistance",
      "questionText": "Implementing AI often creates fear of job displacement and workflow friction. How have you successfully guided a skeptical business unit through AI tool adoption?",
      "rubric": {
        "maxPoints": 10,
        "criteria": "Demonstrates empathetic change management, comprehensive upskilling, and transparent communication.",
        "positiveSignals": ["Champions network", "Incentivized enablement programs", "Empathy towards frontline staff"],
        "redFlags": ["Top-down mandates without training", "Dismissed employee concerns", "No feedback loops"]
      }
    },
    {
      "id": "q4",
      "stage": 4,
      "title": "Long-Term Scalability & Tech Stack Evolution",
      "questionText": "Looking ahead 24 to 36 months, how do you plan to architect your organization's AI capabilities so they remain flexible as underlying frontier foundation models continuously evolve?",
      "rubric": {
        "maxPoints": 10,
        "criteria": "Displays forward-looking architectural adaptability, abstraction layers, and model vendor diversification.",
        "positiveSignals": ["Model-agnostic orchestration layers", "Evaluation harnesses", "Modular microservices"],
        "redFlags": ["Hard vendor lock-in", "No long-term architectural foresight", "Single point of failure"]
      }
    }
  ],
  "asr_normalization_pairs": [
    { "spoken": "hipaa", "written": "HIPAA" },
    { "spoken": "rag", "written": "RAG (Retrieval-Augmented Generation)" },
    { "spoken": "llm", "written": "LLM" },
    { "spoken": "roi", "written": "ROI" },
    { "spoken": "kpi", "written": "KPI" }
  ]
}
```

---

## 2. ASR Acronym Normalization Template

Add this list to your campaign blueprint to guarantee domain terminology is cleanly transcribed during voice interviews:

```json
[
  { "spoken": "hipaa", "written": "HIPAA" },
  { "spoken": "fda", "written": "FDA" },
  { "spoken": "adr", "written": "Adverse Drug Reaction (ADR)" },
  { "spoken": "ehr", "written": "EHR" },
  { "spoken": "emr", "written": "EMR" },
  { "spoken": "kubernetes", "written": "Kubernetes" },
  { "spoken": "k8s", "written": "K8s" },
  { "spoken": "devops", "written": "DevOps" },
  { "spoken": "ci cd", "written": "CI/CD" },
  { "spoken": "api", "written": "API" },
  { "spoken": "saas", "written": "SaaS" },
  { "spoken": "soc two", "written": "SOC 2" }
]
```

---

## 3. Executive Diagnostic Dossier Schema

Generated by `/api/report/generate` and stored in `data/reports.json`:

```typescript
interface ExecutiveReport {
  sessionId: string;
  interviewId: string; // e.g. "INTV-6B18DE"
  campaignId: string;
  campaignTitle: string;
  candidateName: string;
  completedAt: string;
  modality: "voice" | "text";
  overallScore: number; // 0 to 100
  recommendationLevel: "STRONG_HIRE" | "HIRE" | "BORDERLINE" | "NO_HIRE";
  executiveSummary: string;
  categoryScores: {
    category: string;
    score: number; // 0 to 100
    weight: number;
    summary: string;
  }[];
  strengths: string[];
  redFlags: string[];
  questionScorecards: {
    questionId: string;
    questionText: string;
    candidateAnswer: string;
    pointsAwarded: number; // 0 to 10
    maxPoints: number;
    scoringExplanation: string;
    positiveSignalsDetected: string[];
    riskSignalsDetected: string[];
  }[];
}
```

---

## 4. Universal AI Engine Prompts

### 4.1 Turn Evaluation Prompt (Extract)
```text
You are an expert, impartial executive interview evaluator for the domain: {domain_category}.
The candidate was asked:
"{questionText}"

Evaluation Rubric:
{rubric_criteria}

Positive Signals: {positiveSignals}
Red Flags: {redFlags}

Candidate Verbatim Answer:
"{candidateAnswer}"

Analyze the answer rigorously. Return valid JSON only:
{
  "pointsAwarded": <number between 0 and 10>,
  "scoringExplanation": "<concise analytical justification>",
  "positiveSignalsDetected": ["<bullet 1>", "<bullet 2>"],
  "riskSignalsDetected": ["<bullet 1>"]
}
```

### 4.2 Report Synthesis Prompt (Extract)
```text
You are an executive talent assessor and diagnostic auditor.
Generate an exhaustive management dossier based on the completed interview:
Campaign: {campaignTitle} ({domain_category})
Candidate: {candidateName}
Total Questions Evaluated: {numQuestions}

Transcript and Turn Scorecards:
{turnsJson}

Synthesize a thorough diagnostic report in JSON:
{
  "overallScore": <0-100 weighted score>,
  "recommendationLevel": "<STRONG_HIRE|HIRE|BORDERLINE|NO_HIRE>",
  "executiveSummary": "<2-3 paragraphs synthesizing executive strengths, leadership style, and strategic gaps>",
  "categoryScores": [ ... ],
  "strengths": [ ... ],
  "redFlags": [ ... ]
}
```
