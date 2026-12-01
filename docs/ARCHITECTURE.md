# 🏗️ System Architecture: DiagnosticOS AI Screening & Diagnostic Platform

## 1. System Overview

DiagnosticOS separates **Candidate Conversational Intake** (`/screen/[slug]`) from **Administrator Configuration, Verification & Executive Analytics** (`/owner`, `/owner/dashboard`, `/report/[sessionId]`), enforcing strict PII protection, per-campaign AI engine binding (Local Ollama or Cloud models), and serverless cloud persistence.

```mermaid
flowchart TD
    subgraph Candidate_Portal["Candidate / Customer Portal (/screen/[slug])"]
        PII_Intake["Top PII Intake & Privacy Shield\n(Email, Age, Country + Optional Phone/Race)"]
        Modality["Stage 1 Gatekeeper & Mode Selection\n(Voice vs. Text)"]
        Dual_ASR["Synchronous SpeechRecognition +\nMediaRecorder + Signal Meter"]
        Turn_UI["Question & Additional Comments UI\n(Zero Scores or Admin Links Shown)"]
        Receipt["Confidential Receipt\n(Interview ID: INTV-XXXXXX Only)"]
    end

    subgraph Auth_Guard["Security & Access Layer (admin-auth.ts)"]
        Admin_Cookie["HMAC-SHA256 Admin Cookie\n(ADMIN_PASSCODE)"]
        Share_Token["Signed Stakeholder Token\n(?shareToken=...)"]
    end

    subgraph API_Layer["Next.js 16 App Router APIs"]
        AuthAPI["/api/admin/auth"]
        TurnAPI["/api/screen/turn"]
        TranscribeAPI["/api/screen/transcribe"]
        ReportGenAPI["/api/report/generate\n(PII Redacted Prompt + Server Persist)"]
        ReportViewAPI["/api/report/[sessionId]\n(GET Masked/Verified • PATCH Admin Verify)"]
        CampaignAPI["/api/campaigns & /api/sessions"]
    end

    subgraph Model_Router["Per-Screening AI Router (ai-client.ts)"]
        Ollama["Local Ollama (Strict Local Isolation)\n(llama3, llama3.2, qwen2.5, mistral)"]
        CloudAI["Cloud / Paid Providers\n(FreeModel, OpenAI, Anthropic, Gemini, Groq)"]
    end

    subgraph Persistence["Universal Storage Adapter (db.ts)"]
        CloudKV[("Upstash Redis / Vercel KV REST")]
        LocalDisk[("Local / VPS JSON (data/db.json)")]
        TmpFallback[("Serverless /tmp Ephemeral Fallback")]
    end

    PII_Intake --> Modality --> Dual_ASR --> Turn_UI --> TurnAPI
    Turn_UI -->|Finish| ReportGenAPI --> Receipt
    TurnAPI --> Model_Router
    ReportGenAPI --> Model_Router
    ReportGenAPI --> Persistence
    Admin_Cookie --> CampaignAPI
    Admin_Cookie --> ReportViewAPI
    Share_Token --> ReportViewAPI
    Persistence --> ReportViewAPI
```

---

## 2. Security, Confidentiality & PII Isolation

### 2.1 Candidate / Customer Isolation (`AppChrome.tsx`, `ScreeningRunner.tsx`)
- Candidate routes (`/screen/[slug]`) suppress all Admin Studio and Dashboard navigation links.
- No live rubric scorecards, points, or target criteria are sent or rendered on the candidate screen.
- `/api/report/generate` computes and saves the full diagnostic dossier on the server, returning only `{ success: true, sessionId, generatedAt, status: "SUBMITTED" }` to the candidate browser.
- Public `GET /api/campaigns/[slug]` strips `participantRoster` before returning campaign definitions.

### 2.2 PII Protection & Masking (`ScreeningRunner.tsx`, `report/generate`, `report/[sessionId]`)
- Top of every screening collects required **Email**, **Age**, and **Country** plus optional **Phone**, **Race / Ethnicity**, and **Gender**.
- When **Hide My PII** is enabled (default `true`):
  - Prompts sent to external AI models redact Name, Email, Phone, and Race, passing only an anonymized `Participant #INTV-XXXXXX` ID, Age, and Country.
  - Reports mask PII (`email` -> `na••••@domain.com`, `phone` -> `••••1234`, `race`/`gender` -> `Protected (Hidden)`).
  - External stakeholder `?shareToken=` views always show masked PII; only verified Administrators see the **Admin: Reveal PII** toggle.

### 2.3 Administrator Auth & Stakeholder Share Tokens (`admin-auth.ts`)
- `/owner`, `/owner/dashboard`, `/report/[sessionId]`, and all Admin write/list endpoints require an HMAC-SHA256 signed `HttpOnly` cookie verified against `ADMIN_PASSCODE` (default `admin2026`).
- Administrators can verify reports (`PATCH /api/report/[sessionId]`) and issue per-report `?shareToken=` URLs allowing read-only access to a single report without exposing the rest of the workspace.

---

## 3. Per-Screening AI Binding (Local Ollama & Paid Cloud Models)

Each campaign can specify `assignedModelId` (plus `ollamaModelTag` and `ollamaBaseUrl`):
- **Local Ollama Binding (`ollama-*`):** Requests route directly to `${ollamaBaseUrl}/api/chat` with `format: "json"`. If Ollama is unreachable, the platform **never silently falls back to cloud APIs**, preserving strict air-gapped PII privacy and falling back cleanly to deterministic rubric evaluation.
- **Paid / Cloud Models:** Supports OpenAI (`gpt-4o`, `gpt-4o-mini`, `o1`), Anthropic (`claude-3-5-sonnet`), Google Gemini (`gemini-2.5-flash`, `gemini-2.5-pro`, `gemini-3-pro`), Groq (`llama-3.3-70b-versatile`), and FreeModel Gateway (`claude-haiku-5.5`, `deepseek-v4.1-flash-1017`, `grok-4.7`, `gpt-6-luna`).

---

## 4. Resilient Voice Capture Pipeline (`ScreeningRunner.tsx`)

1. **Synchronous User-Gesture Trigger:** `SpeechRecognition` starts synchronously on button click before requesting `getUserMedia`, preserving browser permission tokens on Chrome, Edge, and Safari.
2. **Stale-Closure-Free Keepalive:** Uses `shouldListenRef.current` + `committedTextRef.current` so recognition auto-restarts smoothly across pauses without overwriting earlier spoken text.
3. **MediaRecorder + Live Audio Visualizer + Playback:** Captures audio chunks via cross-browser MIME detection (`audio/webm`, `audio/mp4`, `audio/ogg`), renders a live microphone signal meter (`AudioContext` + `AnalyserNode`), awaits `MediaRecorder.onstop` cleanly, allows in-podium playback, and attaches compact voice clips (`audioDataUrl`) to the report.

---

## 5. Multi-Environment Persistence (`db.ts`)

1. **Upstash Redis / Vercel KV (`cloud_kv`):** Automatically used via REST API when `KV_REST_API_URL` + `KV_REST_API_TOKEN` (or `UPSTASH_REDIS_REST_*`) are configured — shared across all Vercel serverless instances and devices.
2. **Writable Disk (`local_disk`):** Writes to `data/db.json` when running locally, on HostGator VPS, Docker, AWS, GCP, or Azure.
3. **Serverless Fallback (`ephemeral_tmp`):** Prevents `EROFS` errors on Vercel read-only `/var/task` by falling back to `/tmp/ai-screening-data/db.json` + process memory, paired with portable `?cfg=` campaign links (`portable-campaign.ts`).
