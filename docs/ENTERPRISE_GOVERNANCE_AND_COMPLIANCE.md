# Enterprise Governance, Legal Defensibility & Buyer Value Architecture

This document records the concrete architectural, legal-compliance, and evidentiary controls implemented in DiagnosticOS to meet multinational (MNC), listed-company, legal, finance, and HR governance standards.

---

## 1. Executive & Economic Buyer Positioning (Beyond Technical Features)
DiagnosticOS positions its capabilities around measurable corporate governance and financial risk reduction rather than raw AI tooling:
- **Standardized Evaluation Consistency**: Structured weighted rubrics create repeatable, auditable screening records across business units.
- **Cost & Review Time Compression**: Automated intake and cross-report consolidation reduce senior executive and compliance analyst review hours while keeping final decision authority strictly with accountable officers.
- **Zero-Shadow-AI Data Isolation**: Supports private per-user encrypted API vaults, role-based workspace isolation (`SUPER_ADMIN` vs `USER`), and local Ollama routing for sensitive regulatory or HR workflows.

---

## 2. Independent Scoring & Assessment Validity
To prevent arbitrary or cloned score percentages across distinct criteria:
- **Independent Rubric Weighting**: Each evaluation question contributes explicitly scored points (`pointsAwarded / maxPoints`), computed independently per competency pillar rather than copying overall percentages across unrelated dimensions (`src/lib/insight-factors.ts`).
- **Calibrated Sample Benchmarks**: The `sample-leader-001` benchmark (`data/seeds/ai-adoption-leader.json` & `/api/report/sample-leader-001`) differentiates each pillar (`92%` Vision, `76%` Execution/ROI capped pending verification, `84%` Governance/ASR review, `88%` Quality/QA = `85/100` rubric total) so no two indicators share unexplained identical percentages.

---

## 3. Epistemic Discipline: Self-Reported Claims vs. Verified Evidence
DiagnosticOS explicitly separates what a participant *claimed* from what has been *independently corroborated*:
- **Automatic Numeric Claim Detection (`detectUncorroboratedNumericClaims`)**: Quantitative ROI, turnaround percentages (e.g., *"75% reduction"*), dollar amounts, and SLA claims stated verbally or in text are tagged **`Self-Reported • Verify`** in the UI and flagged for documentary/reference verification in `negative_indicators_and_gaps`.
- **Scoring Restraint & Prompt Rules**: Turn evaluation (`/api/screen/turn`) and report compilation (`/api/report/generate`) enforce conservative scoring caps when performance assertions lack baseline audit artifacts or third-party references.
- **Non-Binding AI Decision-Support Banner**: Every report displays a prominent notice confirming outputs reflect automated analysis of self-reported statements rather than audited proof.

---

## 4. Jurisdiction-Aware Data Minimization & Anti-Discrimination Controls
To mitigate EEOC, EU AI Act (Annex III High-Risk Employment AI), GDPR Article 9, and regional PDPA/DPDPA exposure:
- **Protected-Class Exclusion in Recruitment**: `CANDIDATE_INTERVIEW` and talent/leadership screenings default to `collectAge: false`, `collectRace: false`, and `collectGender: false` in `templates-catalog.ts` and Owner Studio (`src/app/owner/page.tsx`).
- **Runtime Enforcement (`ScreeningRunner.tsx`)**: Even if legacy configs exist, employment screenings suppress protected-class fields (`age`, `race`, `gender`) from candidate intake and display a Fair Hiring & Data Minimization notice. Where `age` is enabled in non-employment surveys, it is strictly optional rather than mandatory.
- **Blind Report Profiling (`src/lib/insight-factors.ts`)**: Employment/leadership reports suppress `Age Cohort` profiling and replace it with `Protected-Class Excluded (Blind Evaluation)`.
- **Compliance Warning Gate**: Owner Studio warns administrators if protected-class demographic collection is toggled on for a recruitment workflow.

---

## 5. Accountable Human-in-the-Loop (HITL) Decision Sign-Off & Audit Trail
DiagnosticOS separates system administration from substantive executive or professional accountability:
- **Mandatory Role & Authority Capture**: `PATCH /api/report/[sessionId]` and `/report/[sessionId]` require the decision-maker's **Name**, **Accountable Professional Role/Title** (e.g., *Hiring Panel Chair*, *Chief Compliance Officer*, *Legal Counsel*), and **Written Judgment Rationale** (`>= 10` characters).
- **Independent Judgment Outcomes & Human Override**: Reviewers record one of four explicit determinations—**Confirm After Independent Review**, **Override AI Score & Verdict (Human Prevails)**, **Hold Pending Corroboration**, or **Reject After Human Review**—with full ability to override the numeric AI score and verdict.
- **Three Mandatory Governance Attestations**: Final sign-off requires checking:
  1. Reviewed verbatim transcript & ASR notes
  2. Assessed unverified ROI/metric claims separately
  3. Confirmed fair-use & jurisdiction compliance
- **Immutable Decision Audit Log**: Every sign-off, hold, or human score override is appended to `adminVerification.auditTrail` with actor name, professional role, action, score override delta, and ISO timestamp.
