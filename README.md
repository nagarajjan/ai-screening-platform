# DiagnosticOS — AI Screening & Diagnostic Platform

A generic, domain-category & audience-driven conversational AI screening, survey, and diagnostic platform built with **Next.js 16**, **Recharts**, **Web Speech + MediaRecorder**, and a **Multi-Model AI Engine** (Local **Ollama**, **OpenAI GPT-4o**, **Anthropic Claude**, **Google Gemini**, **Groq Llama**, and **FreeModel Gateway**).

---

## Core Security & Workflow Guarantees

1. **Administrator-Only Creation, Link Sharing & Report Verification:**
   - Only verified Administrators (`ADMIN_PASSCODE`, default `admin2026`) can access `/owner`, `/owner/dashboard`, and `/report/[sessionId]`.
   - Candidates/customers **cannot** access scores, internal evaluations, or reports from their shared link (`/screen/[slug]`).
2. **Participant PII Intake & Privacy Shield:**
   - Every shared link collects required **Email Address**, **Age**, and **Country** plus optional **Phone Number**, **Race / Ethnicity**, and **Gender** right on top of the survey/questionnaire.
   - PII masking (`Hide My PII`) is enabled by default so personal identifiers are redacted before AI model calls and masked on reports unless explicitly revealed by an Administrator.
3. **1-Click Screening Templates & Per-Screening AI / Ollama Binding:**
   - Load pre-built templates (Leadership Interview, Design Thinking, Customer Discovery, Healthcare/Clinical Privacy, Compliance Audit) and tie each screening campaign directly to **Local Ollama** (`llama3`, `llama3.2`, `qwen2.5`, `mistral`) or a **Paid Cloud Model**.
4. **Executive Report Dashboard, Graphs, Verification & Sharing:**
   - Reports open with a visual analytics dashboard (**Competency Radar**, **Question Scoring Bar Chart**, **Signal Balance Donut**) above the detailed executive synthesis, scorecards, and voice recordings.
   - Administrators verify reports and share read-only stakeholder links (`?shareToken=...`) via **Email**, **WhatsApp**, **Slack/Teams**, or export as **PDF**, **Markdown**, **CSV**, and **JSON**.

---

## Quick Start (Windows PowerShell)

```powershell
cd C:\Users\User\.gemini\antigravity\scratch\ai-screening-platform
npm install
npx next dev -p 3001
```

Open:
- **Admin Studio:** `http://localhost:3001/owner` *(Passcode: `admin2026` or your `ADMIN_PASSCODE`)*
- **Admin Dashboard:** `http://localhost:3001/owner/dashboard`

---

## Complete Documentation Suite

- [Quick Start Guide](docs/HOW_TO_START.md) — Local startup, ports, Admin login, and environment variables.
- [Complete User Manual](docs/USER_MANUAL.md) — Step-by-step instructions for every Administrator, Candidate, and Stakeholder workflow.
- [System Architecture](docs/ARCHITECTURE.md) — PII isolation, Admin authentication, per-screening Ollama/Cloud routing, voice capture, and persistence.
- [Cloud & Server Deployment](docs/CLOUD_DEPLOYMENT.md) — Vercel (with Upstash Redis KV), HostGator (`thenewgeninfotech.com`), GCP Cloud Run, AWS App Runner, and Azure.
- [Multi-Environment Vercel & Multi-User RBAC Guide](docs/MULTI_ENVIRONMENT_VERCEL.md) — Hosting 2+ completely isolated Vercel environments and managing Super Users, Normal Users, and personal AI access tokens.
- [Templates & Schemas](docs/TEMPLATES.md) — Built-in templates, JSON blueprints, PII config, and ASR normalization pairs.
- [Testing Guide](docs/TESTING_GUIDE.md) — Step-by-step verification tests across all roles and security boundaries.
