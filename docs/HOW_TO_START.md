# 🚀 Quick Start Guide: DiagnosticOS AI Screening & Diagnostic Platform

This guide walks you through prerequisites, starting the server locally or on Vercel, unlocking the Administrator workspace, and running a complete end-to-end screening.

---

## 1. Prerequisites
- **Node.js**: v18.17+ or v20+ (`node -v`).
- **Browser**: Google Chrome, Microsoft Edge, or Safari (HTTPS or `localhost` required for microphone capture).
- **AI Engine** (Choose at least one):
  - **Local Ollama** (`ollama serve` at `http://localhost:11434`) for free, 100% private on-premises inference.
  - **FreeModel Gateway / Anthropic / OpenAI / Google Gemini / Groq** API key.
- **Persistent Cloud Storage on Vercel (Recommended)**:
  - Connect **Upstash Redis / Vercel KV** in Vercel Storage (`KV_REST_API_URL` + `KV_REST_API_TOKEN`) so customer reports persist across all devices and serverless containers.

---

## 2. Starting the Platform Locally

### Step 1: Open PowerShell in the Project Folder
```powershell
cd C:\Users\User\.gemini\antigravity\scratch\ai-screening-platform
```

### Step 2: Start the Development Server
- **Port 3000 (Default):**
  ```powershell
  npm run dev
  ```
- **Port 3001 (PowerShell Note: invoke `npx next dev` directly so PowerShell does not eat `--`):**
  ```powershell
  npx next dev -p 3001
  ```
  *(Or `npm run dev '--' -p 3001` or `$env:PORT=3001; npm run dev`).*

### Step 3: Build & Run Production Mode Locally
```powershell
npm run build
npm run start
```

---

## 3. Environment Variables Reference (`.env` or Vercel Settings)

| Variable | Required? | Description |
| :--- | :--- | :--- |
| `ADMIN_PASSCODE` | Recommended | Passcode protecting `/owner`, `/owner/dashboard`, and `/report/*` (defaults to `admin2026`). |
| `FREEMODEL_API_KEY` | Optional | API key for FreeModel Gateway (`claude-haiku-5.5`, `deepseek-v4.1-flash-1017`, `grok-4.7`, `gpt-6-luna`). |
| `OPENAI_API_KEY` | Optional | OpenAI key (`gpt-4o`, `gpt-4o-mini`, `o1`) + Whisper audio transcription. |
| `GEMINI_API_KEY` | Optional | Google Gemini REST API key (`gemini-2.5-flash`, `gemini-2.5-pro`) + audio transcription. |
| `GROQ_API_KEY` | Optional | Groq key (`llama-3.3-70b-versatile`) + Whisper audio transcription. |
| `ANTHROPIC_API_KEY` | Optional | Anthropic direct Claude key (`claude-3-5-sonnet`). |
| `OLLAMA_BASE_URL` | Optional | Local or remote Ollama server URL (defaults to `http://localhost:11434`). |
| `KV_REST_API_URL` & `KV_REST_API_TOKEN` | Recommended (Vercel) | Auto-injected when connecting Upstash Redis / Vercel KV for permanent cross-device storage. |

---

## 4. Core Navigation URLs

| Role | URL | Purpose | Access Rule |
| :--- | :--- | :--- | :--- |
| **Admin Studio** | `/owner` | Load templates, bind Ollama/Cloud AI models, configure PII fields, create & publish screening links. | **Admin Only** (Passcode required) |
| **Admin Dashboard** | `/owner/dashboard` | View campaigns, monitor sessions, inspect storage status, and open reports. | **Admin Only** (Passcode required) |
| **Candidate Screening Link** | `/screen/[slug]` | Complete Participant PII Intake, Gatekeeper, Voice/Text Q&A + Additional Comments. | **Public Candidate Link** (Scores & Admin links hidden) |
| **Voice Pre-Selected Link** | `/screen/[slug]?mode=voice` | Opens directly with Voice Interview selected. | **Public Candidate Link** |
| **Admin Executive Report** | `/report/[sessionId]` | Top visual charts/KPIs, masked/revealed PII, Admin Verification, Share & Download tools. | **Admin Only** |
| **Stakeholder Shared Report** | `/report/[sessionId]?shareToken=...` | Read-only executive report shared by Admin with interested parties (PII masked). | **Valid Share Token Only** |

---

## 5. 60-Second End-to-End Walkthrough

1. **Admin Login:** Visit `http://localhost:3001/owner` and enter the Administrator passcode (`admin2026` or your `ADMIN_PASSCODE`).
2. **Create from Template:** Click a template (e.g., **Candidate & Leadership Interview** or **Healthcare / Clinical Privacy Screener (Ollama)**).
3. **Tie AI Model:** Under **Step 8**, keep Global Default or tie **Local Ollama** / a **Paid Cloud Model** specifically to this screening.
4. **Publish & Share Link:** Scroll down, click **Publish & Generate Audience Link**, and copy the Voice or Default link to send to your customer/candidate.
5. **Candidate Completes Screening:** Candidate opens the link, enters **Email**, **Age**, **Country** (plus optional **Phone**, **Race**, **Gender** with **Hide My PII** enabled), answers each question in Voice or Text + adds optional **Comments**, and clicks **Done**.
6. **Admin Verifies & Shares Report:** Candidate sees only their confirmation ID (`INTV-XXXXXX`). Admin opens `/owner/dashboard`, clicks **View Report**, reviews the **Top Dashboard & Graphs**, clicks **Verify & Approve Report**, and shares via **Email / WhatsApp / Secure Link** or downloads **PDF / Markdown / CSV / JSON**.
