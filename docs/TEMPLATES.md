# 📋 Screening Templates & Schemas Reference

DiagnosticOS includes **6 built-in 1-click Screening Templates** in `/owner` (`src/lib/templates-catalog.ts`) as well as extensible JSON/CSV formats for custom campaigns.

---

## 1. Built-In 1-Click Screening Templates (`src/lib/templates-catalog.ts`)

| Template Name | Domain Category | Ideal AI Model | Key Gatekeepers & Rubrics |
| :--- | :--- | :--- | :--- |
| **Candidate & Leadership Interview** | Executive & Leadership Talent Screening | Cloud AI (`claude-haiku-5.5` / `gpt-4o`) | 5+ yr leadership hard-stop; Strategic Vision, Technical ROI, PII/Security Governance, Change Leadership |
| **Design Thinking & UX Survey** | Product Development / Design Thinking Survey | Cloud AI (`claude-haiku-5.5`) | Role & frequency selectors; Empathize, Root Problem Framing, Ideation, Prototype Validation KPIs |
| **Customer Discovery & Product Feedback** | Customer Discovery & Product Feedback | Cloud AI (`claude-haiku-5.5`) | Usage tenure & 1–10 NPS score; Realized Value, Friction & Support, Renewal/Expansion Drivers |
| **Healthcare / Clinical Privacy Screener (Ollama)** | Healthcare / Clinical Intake & ADR Screening | **Local Ollama** (`ollama-llama3`) | Emergency check & 18+ consent hard-stop; Symptom Severity, Temporal Onset, Concomitant Meds |
| **Enterprise Compliance & Risk Audit** | Financial Compliance & Risk Audit | Cloud AI (`claude-haiku-5.5` / `gpt-4o`) | SOC 2 / ISO 27001 hard-stop; PII Encryption & Residency, Incident SLA, SSO/RBAC Governance |
| **Market, Customer & Competitive Strategy Survey** | Market Research, Product & Competitive Strategy | Cloud AI (`claude-haiku-5.5`) | Viewpoint, Sector, Adoption Status & Growth focus; captures Customer View, Product/Service Fit, Market Adoption, Competitive Edge, Development Growth & Gaps segmented by Age Cohort & Market |

---

## 2. Campaign Blueprint JSON Schema (With PII & Model Binding)

```json
{
  "campaign_id": "camp_1796000000",
  "slug": "custom-screening-2026",
  "title": "Private AI & Security Screening",
  "domain_category": "Healthcare / Clinical Intake",
  "audience_type": "Patients & Trial Participants",
  "assigned_model_id": "ollama-llama3",
  "ollama_model_tag": "llama3.2",
  "ollama_base_url": "http://localhost:11434",
  "pii_config": {
    "collectEmail": true,
    "collectAge": true,
    "collectCountry": true,
    "collectPhone": true,
    "collectRace": true,
    "collectGender": true,
    "hidePiiFromAiAndReports": true
  },
  "agent_persona": {
    "name": "Dr. Clara",
    "tone": "Calm, empathetic, and medically precise",
    "greeting": "Hello. Your personal details are kept strictly confidential."
  },
  "stage_1_gatekeeper": [
    {
      "id": "gk_consent",
      "label": "Confirm you are 18+ or completing with guardian supervision:",
      "type": "boolean",
      "options": ["Yes", "No"],
      "hard_stop": true,
      "disqualify_reason": "Adult or guardian confirmation required."
    }
  ],
  "insight_criteria": [
    {
      "id": "q1_symptoms",
      "insight_category": "Symptom Profile",
      "question": "Please describe any symptoms you have noticed and their severity.",
      "validation_rule": "Must describe symptom nature and severity level.",
      "isMandatory": true,
      "maxPoints": 25,
      "positive_signals": ["Specific severity level", "Clear timeline"],
      "negative_signals": ["Escalating acute red-flag symptoms"],
      "scoringRubric": {
        "fullCreditCriteria": "Details nature, location, and severity clearly.",
        "partialCreditCriteria": "Mentions symptom without severity.",
        "zeroCreditCriteria": "Non-responsive."
      }
    }
  ],
  "asr_normalization_pairs": [
    { "spoken_term": "pii", "canonical_term": "PII" },
    { "spoken_term": "oh tea see", "canonical_term": "OTC" }
  ]
}
```

---

## 3. Participant Roster CSV Template (`public/templates/participants_template.csv`)

Upload this CSV in **Step 7** of `/owner` to generate personalized invite links:

```csv
name,email,role
Alice Smith,alice@acme.com,VP Engineering
Bob Chen,bob@globex.io,Enterprise Architect
```

---

## 4. Common Domain ASR Normalization Pairs

```json
[
  { "spoken_term": "pii", "canonical_term": "PII" },
  { "spoken_term": "hipaa", "canonical_term": "HIPAA" },
  { "spoken_term": "sock two", "canonical_term": "SOC 2" },
  { "spoken_term": "jee dee pee are", "canonical_term": "GDPR" },
  { "spoken_term": "cube nettes", "canonical_term": "Kubernetes" },
  { "spoken_term": "are oh eye", "canonical_term": "ROI" },
  { "spoken_term": "you ex", "canonical_term": "UX" },
  { "spoken_term": "en pee es", "canonical_term": "NPS" }
]
```
