# 🏗️ System Architecture: Universal AI Screening & Diagnostic Platform

## 1. System Overview

The platform is designed as an enterprise-grade, high-throughput, domain-agnostic screening and diagnostic framework. It separates **Candidate Conversational Intake** from **Confidential Analytical Evaluation**, providing real-time multimodal interaction while safeguarding organizational rubrics.

```mermaid
flowchart TD
    subgraph Candidate_Interface["Candidate / Customer Interface (/screen/[slug])"]
        UI_Modality["Modality Selector (Voice vs. Text)"]
        TTS["Web Speech Synthesis (Question Audio)"]
        Dual_ASR["Dual-Pipeline Speech Capture\n(MediaRecorder + SpeechRecognition)"]
        Candidate_View["Live Answer Typing & Stepper\n(Question X of Y • Done Button)"]
        Confidential_Exit["Candidate Completion Screen\n(Interview ID: INTV-XXXXXX, Zero Scores Shown)"]
    end

    subgraph Core_Engine["Next.js 14+ App Router & API Endpoints"]
        TurnAPI["/api/screen/turn\n(Rubric Evaluation & Scorer)"]
        TranscribeAPI["/api/screen/transcribe\n(Whisper / Gemini Audio Transcribe)"]
        ReportAPI["/api/report/generate\n(Executive Synthesis Engine)"]
        AdminAPI["/api/admin/models\n(Provider Key Management)"]
        BlueprintAPI["/api/owner/generate-blueprint\n(Dynamic Campaign Generator)"]
    end

    subgraph Multi_Model_Engine["Universal AI Caller (ai-client.ts)"]
        OpenAI_Adapter["OpenAI (GPT-4o, GPT-4o-mini, o1)"]
        Google_Adapter["Google Gemini (2.5-Flash, 2.5-Pro, 3-Pro)"]
        Groq_Adapter["Groq LPUs (Llama 3.3 70B, Llama 3.1 8B)"]
        Anthropic_Adapter["Anthropic (Claude 3.5 Sonnet)"]
        Ollama_Adapter["Local Ollama (Llama 3 @ localhost:11434)"]
    end

    subgraph Management_Interface["Administrator & Management Portal"]
        Owner_Campaign["Campaign Creator & Blueprint Editor (/owner)"]
        Model_Modal["Admin AI Model & Key Manager Modal"]
        Owner_Dashboard["Executive Dossier Tracking (/owner/dashboard)"]
        Confidential_Report["Executive Diagnostic Dossier (/report/[sessionId])\n(Radar Chart, Scoring, Flags, Recommendations)"]
    end

    subgraph Storage["Persistence Layer (JSON / SQLite)"]
        Campaign_DB[("data/campaigns.json")]
        Session_DB[("data/sessions.json")]
        Report_DB[("data/reports.json")]
        Config_DB[("data/ai-config.json")]
    end

    UI_Modality --> TTS --> Dual_ASR --> Candidate_View
    Candidate_View -->|Submit Answer Turn| TurnAPI
    Dual_ASR -->|Fallback Audio Chunks| TranscribeAPI
    Candidate_View -->|Final Turn Done| ReportAPI --> Confidential_Exit
    
    TurnAPI --> Multi_Model_Engine
    ReportAPI --> Multi_Model_Engine
    BlueprintAPI --> Multi_Model_Engine
    
    Multi_Model_Engine --> OpenAI_Adapter
    Multi_Model_Engine --> Google_Adapter
    Multi_Model_Engine --> Groq_Adapter
    Multi_Model_Engine --> Anthropic_Adapter
    Multi_Model_Engine --> Ollama_Adapter

    ReportAPI --> Report_DB
    Report_DB --> Confidential_Report
    Session_DB --> Owner_Dashboard
    Config_DB --> AdminAPI
    AdminAPI --> Model_Modal
    Owner_Campaign --> BlueprintAPI --> Campaign_DB
```

---

## 2. Core Architectural Pillars

### 2.1 Dual-Pipeline Voice Capture Engine
A frequent pitfall in web speech applications is premature audio cutoff or browser `onend` bounce events (especially on Windows Chromium). The platform overcomes this with a **Dual-Pipeline Audio Capture** mechanism:
1. **Primary Streaming Layer**: `window.SpeechRecognition` / `window.webkitSpeechRecognition` with continuous listening and an active `shouldListenRef` keepalive loop. Interim and final transcripts stream directly into the React UI text area.
2. **Secondary Audio Chunk Stream Layer**: An unthrottled `navigator.mediaDevices.getUserMedia({ audio: true })` session feeds into a `MediaRecorder` instance.
3. **Fail-Safe Transcribe Fallback**: If the candidate speaks but silence detection abruptly stops the Web Speech API before recognition registers, clicking the **Done** button automatically sends the buffered `MediaRecorder` audio chunk blob to `/api/screen/transcribe`.
4. **Candidate Control**: The candidate can pause, resume, or manually type/edit within the text area at any moment before hitting **Done**.

### 2.2 Universal Multi-Model LLM Abstraction (`ai-client.ts`)
The platform decouples business logic from proprietary model vendors:
- Any endpoint (`/api/screen/turn`, `/api/report/generate`, `/api/owner/generate-blueprint`) calls a single function:
  ```typescript
  callConfiguredAI({ systemPrompt, userPrompt, temperature, jsonMode });
  ```
- The dispatcher inspects `data/ai-config.json` and invokes the administrator's chosen model:
  - **OpenAI**: Native REST fetch using standard `Bearer sk-...` authorization.
  - **Google Gemini**: Uses `@google/genai` or Gemini REST endpoints with `x-goog-api-key`.
  - **Groq (Meta Llama)**: OpenAI-compatible endpoints with ultra-fast token streaming.
  - **Anthropic**: Messages API via standard header format.
  - **Ollama**: Local HTTP POST to `http://localhost:11434/api/generate` for air-gapped environments.

### 2.3 Strict Confidentiality & Admin Isolation Architecture
Diagnostic scores, rubric weightings, and potential red flags are strictly shielded from the candidate:
- **Client Sanitization**: The candidate runner component (`ScreeningRunner.tsx`) receives only public question metadata (e.g. `title`, `questionText`).
- **Turn API Response**: When `/api/screen/turn` evaluates an answer, it computes points and explanations for the database, but returns a stripped response to the candidate runner.
- **Completion Route**: On the final turn, `/api/report/generate` synthesizes the executive dossier, generates the persistent report in `data/reports.json`, records the session in `data/sessions.json`, and returns `{ success: true, sessionId, interviewId: "INTV-XXXXXX" }`.
- **Candidate Terminal State**: The UI switches to `SUBMITTED`, showing only the confirmation details and Interview ID. The candidate is never redirected to `/report/[sessionId]`.
- **Management Access Only**: The executive report and dashboard are accessible exclusively via `/owner/dashboard` and `/report/[sessionId]`.

### 2.4 Domain-Category Agnostic Campaign Engine
The platform dynamically shifts behavior based on the campaign's domain category and target audience:
- **Campaign Configuration**: Stores domain category, persona tone, gatekeeper criteria, and multi-stage questions.
- **Dynamic Rubrics**: Each question carries its own rubric scorecard (Points 0-10, positive signals, red flags).
- **ASR Acronym Normalizer**: Domain-specific jargon (e.g., `HIPAA`, `ADR`, `FDA`, `EHR`, `Kubernetes`, `RAG`) is automatically corrected from voice phonetic strings before scoring.
