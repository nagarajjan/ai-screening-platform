# 📖 User Manual: AI Screening & Diagnostic Platform

This comprehensive user manual covers both **Administrator & Management workflows** and **Candidate / Customer interview workflows**.

---

# SECTION 1: Administrator & Management Guide

## 1.1 Managing AI Models & API Keys
The platform includes a universal multi-model engine supporting **OpenAI**, **Google Gemini**, **Meta Llama (via Groq)**, **Anthropic Claude**, and **Local Ollama**.

### Steps to Configure AI Models:
1. Open [http://localhost:3001/owner](http://localhost:3001/owner) or [http://localhost:3001/owner/dashboard](http://localhost:3001/owner/dashboard).
2. Click the **"🤖 AI Models & API Keys"** button in the top navigation bar.
3. In the modal:
   - **Select Active Model**: Pick from flagship choices:
     - `Google Gemini 2.5 Flash` (Fastest, ultra-responsive live interviews)
     - `Google Gemini 2.5 Pro` (Exhaustive diagnostic reasoning)
     - `OpenAI GPT-4o` (Omni multi-modal standard)
     - `OpenAI GPT-4o Mini` (Cost-effective high throughput)
     - `OpenAI o1 Reasoning` (Deep risk and causality analysis)
     - `Meta Llama 3.3 70B (Groq)` (Blazing fast 500+ tok/s LPUs)
     - `Claude 3.5 Sonnet` (Nuanced tone and rubric alignment)
     - `Local Ollama (llama3)` (100% private on-premises offline inference)
   - **Enter API Key**: Enter your key in the corresponding provider field (`sk-...`, `AIza...`, `gsk_...`, etc.).
   - **Test Connection**: Click **"Test Connection"** to verify ping and credentials.
   - **Save**: Click **"Save Configuration"**. Keys are encrypted/masked and persisted in `data/ai-config.json`.

---

## 1.2 Creating Custom Screening Campaigns
The platform is 100% domain-agnostic. You can create screening campaigns for:
- Corporate leadership & executive hiring
- Clinical trial adverse event intake & pharmacovigilance
- Customer onboarding & satisfaction discovery
- Technical engineering diagnostics

### Campaign Creation Steps:
1. Navigate to [http://localhost:3001/owner](http://localhost:3001/owner).
2. Fill out the **Campaign Creator Form**:
   - **Campaign Slug**: Unique URL path (e.g., `ai-adoption-leader-2026`).
   - **Campaign Title**: Full title (e.g., `VP of Enterprise AI Adoption & Transformation`).
   - **Domain Category**: Select or type your industry (Healthcare, Legal, Engineering, Customer Service, etc.).
   - **Target Audience**: Who is being screened (e.g., Senior Executives, Post-op Patients, Enterprise Clients).
   - **Tone & Persona**: Conversational, Clinical, Inquisitive, or Formal.
   - **Stage 1 Gatekeeper Criteria**: Non-negotiable baseline requirements (years of experience, certifications, etc.).
   - **Evaluation Criteria & Weightings**: Rubric dimensions (e.g., Strategic Vision 30%, Risk Mitigation 30%, Change Management 40%).
3. Click **"Generate AI Blueprint"**.
4. The system automatically generates:
   - Dynamic multi-stage questions
   - 0-10 point rubric scorecards with positive signals and red flags
   - ASR normalization pairs (ensuring acronyms like `HIPAA`, `Kubernetes`, `RAG` transcribe cleanly).
5. Review and edit the questions or rubrics, then click **"Publish Campaign"**.
6. The candidate link is immediately active at `http://localhost:3001/screen/[your-slug]`.

---

## 1.3 Monitoring Submissions & Management Dashboard
1. Navigate to [http://localhost:3001/owner/dashboard](http://localhost:3001/owner/dashboard).
2. The dashboard displays:
   - **Total Completed Screenings**
   - **Average Candidate Score**
   - **High-Potential / Flagged Candidate Ratios**
   - **Live Candidate Dossier Table**: Shows Interview Reference ID (`INTV-XXXXXX`), Candidate Name, Campaign Title, Modality (Voice vs. Text), Completed Timestamp, Overall Score (0-100), and Status.
3. Click **"View Full Dossier"** next to any record to open the detailed diagnostic report (`/report/[sessionId]`).

---

## 1.4 Generating & Sharing Candidate Links
Administrators can share campaign links in multiple formats:

1. **Standard Anonymous Link**:
   `http://localhost:3000/screen/[campaign-slug]`
2. **Forced Modality Links**:
   - Voice Only: `http://localhost:3000/screen/[campaign-slug]?mode=voice`
   - Text Only: `http://localhost:3000/screen/[campaign-slug]?mode=text`
3. **Personalized Customer Invitations**:
   Pre-populate the candidate's name, email, and role:
   `http://localhost:3000/screen/[campaign-slug]?name=Sarah+Connor&email=sarah@cyberdyne.com&role=VP+Security&mode=voice`
   - Greets candidate warmly by name.
   - Binds the candidate's official details to their analytical report upon completion.
4. **Internet Distribution via Cloudflare Tunnel**:
   Run `npx cloudflared tunnel --url http://localhost:3000` to share a public HTTPS link with external clients worldwide.

---

# SECTION 2: Candidate / Customer Interview Guide

## 2.1 Interview Setup & Modality Choice
When a candidate clicks their invitation link (e.g., `http://localhost:3001/screen/ai-adoption-leader-2026`):
1. **Modality Selection**:
   - **Voice Interview Mode (Mic)**: Ideal for hands-free, spoken conversations.
   - **Text Interview Mode (Keyboard)**: Accessible fallback for noisy environments or candidates without microphone access.
2. Clicking **"Start Voice Interview"** requests browser mic permission. Candidates should click **"Allow"**.

---

## 2.2 Voice Interview Experience (Step-by-Step)
1. **Audio Question Playback**:
   - The platform speaks each question aloud using natural browser speech synthesis.
   - The question text remains permanently on screen for continuous visual reference.
   - A **"🔊 Re-play Audio"** button is always accessible if the candidate wishes to hear the question again.
2. **Progress Stepper & Step Pills**:
   - Top banner clearly shows: `Question 1 of 4 • 25% Completed`.
   - Visual step pills (`1`, `2`, `3`, `4`) indicate current status:
     - Blue glow: Currently active question
     - Solid emerald check: Completed questions
     - Slate gray: Upcoming questions
3. **Live Spoken Answer Typing**:
   - The candidate clicks **"🎤 Start Speaking (Mic)"**.
   - An active recording timer appears: `● Recording Active (12s) LIVE`.
   - Words spoken by the candidate type out in real-time in the large answer text area.
   - **Candidate Edit Freedom**: The candidate can freely edit, fix typos, or add bullet points directly with their keyboard if desired.
4. **Submitting the Answer via "Done" Button**:
   - While answering questions 1 to 3, the button displays: **`✓ Done with Question X (Next Question)`**.
   - On the final question (e.g. Question 4), the button automatically shifts to: **`✓ Done & Finish Interview (Generate Report)`**.
   - Clicking Done stops the microphone cleanly, captures any buffered audio chunks, submits the transcript turn to the AI evaluation engine, and advances to the next question.
5. **Submitted Answers for Reference**:
   - Below the active answering area, an accordion titled **"Your Submitted Answers for Reference"** allows candidates to review their verbatim answers from earlier questions at any time.

---

## 2.3 Candidate Completion & Confidentiality Notice
Once the final question is submitted:
1. The candidate is presented with the **Official Completion Screen**.
2. Key features:
   - **Unique Interview Reference ID**: e.g., `INTV-6B18DE` with a one-click **"Copy ID"** button.
   - **Session Details**: Campaign Title, Date/Time, Modality (Voice with Microphone), Total Questions Answered.
   - **Confidentiality & Administrator Routing Notice**:
     > *"Thank you for completing this screening session. Your responses and audio transcription have been securely transmitted to the hiring / management team for executive review. Diagnostic evaluations and scoring are kept confidential and are accessible only to the organization administrator."*
3. **Candidate Privacy Guarantee**:
   - At no point does the candidate see proprietary diagnostic scores, internal red flags, rubric ratings, or comparative rank.
