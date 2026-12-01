# 📖 Complete User Manual: Step-by-Step Guide for All Functionality

This manual provides step-by-step instructions for every feature in the **DiagnosticOS AI Screening & Diagnostic Platform** across **Administrator**, **Candidate / Customer**, and **External Stakeholder** roles.

---

# PART 1: Administrator Guide (Restricted Access)

## 1.1 Signing In as Administrator
Only Administrators can create screenings, share/publish candidate links, configure AI models, and verify reports.

1. Open `/owner` or `/owner/dashboard` (or click **Admin Dashboard** / **Create Screening** in the header).
2. On the **Administrator Verification Required** screen, enter the **Administrator Passcode**:
   - Default passcode: `admin2026`
   - Custom production passcode: set `ADMIN_PASSCODE` in your Vercel Environment Variables or `.env`.
3. Click **Unlock Administrator Workspace**. Your session remains verified for 7 days until you click **Sign Out**.

---

## 1.2 Configuring Global AI Models & API Keys
1. Inside `/owner` or `/owner/dashboard`, click **AI Models & API Keys**.
2. Choose your global fallback model (`FreeModel Claude Haiku 5.5`, `Google Gemini 2.5 Flash/Pro`, `OpenAI GPT-4o`, `Meta Llama 3.3 Groq`, `Anthropic Claude 3.5 Sonnet`, or `Local Ollama`).
3. Enter the corresponding API key (or Ollama Base URL `http://localhost:11434`).
4. Click **Test Connection** to verify live response latency, then click **Save Configuration**.

---

## 1.3 Creating a Screening Campaign (Step-by-Step)

### Method A: 1-Click Ready-to-Use Template (Fastest)
1. Open `/owner`.
2. In the **Ready-to-Use Screening Templates** bar at the top, click one of the 5 pre-built templates:
   - **Candidate & Leadership Interview**
   - **Design Thinking & UX Survey**
   - **Customer Discovery & Product Feedback**
   - **Healthcare / Clinical Privacy Screener (Ollama)**
   - **Enterprise Compliance & Risk Audit**
3. The entire form—Domain, Audience, Objective, PII configuration, recommended AI/Ollama model, Stage 1 Gatekeepers, Stage 2 Questions, Scoring Rubrics, and ASR pairs—loads immediately.

### Method B: Custom AI Auto-Architect Blueprint
1. Select a preset or enter custom values in Steps 1–7:
   - **1. Domain Category** & **2. Target Audience**
   - **3. Product / Job / Survey Description Context** (paste text or upload `.txt`, `.md`, `.json`)
   - **4. Audience Background**, **5. Screening Objective**, **6. Insight Categories**
   - **7. Candidate / Customer Roster CSV** (optional — generates per-person invite links)
2. Click **Auto-Generate Screening Blueprint from Criteria** to let the AI design custom Stage 1 Gatekeepers and Stage 2 Questions with rubrics.

---

## 1.4 Tying Ollama or a Paid Cloud Model to a Screening (Step 8)
Every screening campaign can run on its own dedicated AI model:

1. Scroll to **8. Tie AI Model to This Screening (Local Ollama or Paid Model)**.
2. Choose from the dropdown:
   - **Use Global Platform Default**: Inherits the global setting from **AI Models & API Keys**.
   - **Local & Private Ollama Models**: Choose `Ollama Local — Llama 3`, `Llama 3.2`, `Qwen 2.5`, or `Mistral 7B`.
     - Specify the **Ollama Model Tag** (e.g., `llama3`, `qwen2.5`, `mistral`, `deepseek-r1`) and **Ollama Endpoint URL** (default `http://localhost:11434`).
     - **Privacy Guarantee:** Screenings tied to Ollama execute strictly on your Ollama endpoint and never silently fall back to external cloud APIs.
   - **Paid / Cloud Models**: Choose `GPT-4o`, `GPT-4o Mini`, `OpenAI o1`, `Claude 3.5 Sonnet`, `Gemini 2.5 Pro/Flash`, `Groq Llama 3.3 70B`, or `FreeModel Claude Haiku 5.5`.

---

## 1.5 Configuring Top PII Intake & Privacy Masking (Step 9)
1. Scroll to **9. Top Intake Fields & PII Privacy Shield (Shown Above Survey)**.
2. **Always Collected at Top of Link:** `Email Address` (Required), `Age` (Required), `Country` (Required), plus optional `Full Name or Alias`.
3. Check/uncheck optional demographic fields:
   - `Phone (Optional)`
   - `Race (Optional)`
   - `Gender (Optional)`
4. Ensure **Hide PII in AI & Shared Reports (Default On)** is checked so participant names, emails, phone numbers, and race are redacted from third-party AI prompts and masked on reports.

---

## 1.6 Publishing & Sharing Links to Candidates / Customers
1. Review or edit questions, Mandatory/Optional flags, and point weights in the Blueprint Review section.
2. Click **Publish & Generate Audience Link**.
3. Use the **Share Screening Link via Email / Text (SMS) / WhatsApp** panel right below (or click **Share Link** on any Campaign card inside `/owner/dashboard`):
   - Enter the client/candidate's **Name**, **Email Address**, and/or **Phone / WhatsApp Number**.
   - Select **Voice Interview**, **Text Chat**, or **Let Recipient Choose**.
   - Click **Share via Email**, **Share via WhatsApp**, **Share via Text / SMS**, or **Track & Copy Link**.
   - This automatically creates a tracked session with status **`NOT STARTED`** (`sid=INTV-XXXXXX`) so you can monitor when they begin or finish.
   - *(Note: On Vercel without Upstash Redis KV, custom campaigns automatically include a `?cfg=...` portable payload so external users can open them on any device).*

---

## 1.7 Admin Workflow Dashboard: Filtering by Category, Date, Time, Status & Taking Actions

1. Visit `/owner/dashboard` (sign in with Admin passcode if prompted).
2. View the **5 Live Status KPI Cards** at the top:
   - **Completed** (Reports ready for Admin review)
   - **In-Progress** (Candidate submitted Stage 1 Gatekeeper & PII intake and is actively answering)
   - **Disqualified** (Candidate failed a Stage 1 Gatekeeper hard-stop rule)
   - **Not Started** (Admin sent an invite link; awaiting participant start)
3. **Filter & Organize Reports:**
   - **Category Filter & Group Toggle:** Filter by **Domain Category** or click the **Group by Category** icon to organize rows into category sections.
   - **Date & Time:** Filter by **Today (Last 24h)**, **Last 7 Days**, or **Last 30 Days**, and sort by **Newest/Oldest Date & Time**, **Category**, or **Status**. Every row displays exact **Date** and **Time**.
   - **Status Pills & Search:** Click `ALL`, `COMPLETED`, `IN-PROGRESS`, `DISQUALIFIED`, or `NOT STARTED`, or search by name, email, session ID, or campaign title.
4. **Admin Actions Directly from Each Row:**
   - **Completed Sessions:** Click **Review Report** (`/report/[sessionId]`), **Download** (`.md`, `.csv`, `.json`), or **Share** (Email, WhatsApp, Text/SMS, or Secure Stakeholder Link `?shareToken=...`).
   - **Not Started / In-Progress Sessions:** Click **Send / Remind** to resend the tracked screening link via Email, Text/SMS, or WhatsApp.
   - **Disqualified Sessions:** Inspect exact Gatekeeper hard-stop disqualification reason and timestamp.

---

## 1.8 Reviewing, Verifying, Sharing & Downloading Reports (Admin Only)

### Opening a Report
Click **Review Report** next to any `COMPLETED` session on `/owner/dashboard` (or open `/report/[sessionId]`).

### Reading the Executive Dashboard & Visual Graphs (Top of Report)
At the top of every report, you will see:
1. **Participant Profile & PII Privacy Card:** Displays `Age` and `Country`, with `Name`, `Email`, `Phone`, and `Race` **masked by default**. Administrators can click **Admin: Reveal PII** to inspect raw identity fields.
2. **4 KPI Summary Cards:** **AI Fit Score (`/100`)**, **Rubric Score (`%` & points)**, **Positive vs. Risk Signal Balance**, and **Question Count / Modality / Gatekeeper Status**.
3. **3 Interactive Charts:**
   - **Competency & Pillar Radar Chart:** Visualizes strengths and gaps (`0–100`) across all evaluation pillars.
   - **Question Scoring Breakdown Bar Chart:** Compares `Earned` vs. `Max` points for every question (`Q1`, `Q2`, ...).
   - **Positive vs. Risk Signal Balance Donut Chart:** Shows ratio of verified positive signals vs. gaps/risks.
4. **Detailed Sections Below Dashboard:** Executive Synthesis, Gatekeeper Responses, Question Scorecards (including **Participant Answer**, **Additional Comments**, **Rubric Feedback**, and playable **Voice Recording** audio clips), Positive/Negative Matrix, Category Breakdowns, 3 Strategic Options, Roadmap, and Verbatim Transcript.

### Administrator Verification
1. Scroll to **Administrator Report Verification Control** inside the report.
2. Enter your **Verifier Name** (e.g., `HR Admin`) and **Verification Notes / Panel Decision**.
3. Click **Verify & Approve Report**. The report header updates to a green **Verified by ...** badge.

### Sharing Report with Interested Parties (Email, WhatsApp, Slack/Teams, Secure Link)
1. Click **Share to Interested Party** in the top action bar of the report.
2. A secure read-only **Stakeholder Report URL** (`/report/[sessionId]?shareToken=...`) is generated.
   - Interested parties holding this link can view ONLY this specific report (with PII masked) and **cannot** open Admin Studio, Dashboard, or other candidate reports.
3. Choose your sharing channel:
   - **Copy Secure Link** (send via any messaging or ATS tool)
   - **Share via Email** (opens your email client pre-filled with Executive Summary, Score, Verdict, Verification status, and Secure Link)
   - **Share via WhatsApp** (pre-filled executive summary + link)
   - **Copy Brief for Slack / Teams** (formatted summary + link)

### Downloading Reports
Use the top bar buttons to export in any format:
- **Print / PDF** (clean print layout)
- **Markdown** (`report_<sessionId>.md`)
- **CSV** (`scorecard_<sessionId>.csv` for Excel / HR / ATS import)
- **JSON** (`report_<sessionId>.json`)

---

# PART 2: Candidate / Customer Guide (Shared Screening Link)

1. **Open the Invitation Link** sent by the Administrator (`/screen/<slug>`).
   - *Security Notice:* Participant links show a locked screening portal with **no access** to Admin pages, scorecards, or reports.
2. **Complete Top Participant Profile & PII Privacy Card:**
   - Enter **Email Address** (required), **Age** (required), and **Country** (required).
   - Optionally enter **Full Name/Alias**, **Phone Number**, **Race / Ethnicity**, or **Gender**.
   - Keep **Hide My PII** checked to redact your personal identifiers from AI processing and stakeholder reports.
3. **Answer Stage 1 Gatekeeper & Pick Mode:** Answer eligibility questions, choose **Voice Interview** or **Text Chat Interview**, check consent, and click **Continue**.
4. **Voice Mode Answering + Comments:**
   - Listen to the question audio (click **Re-play Audio** anytime).
   - Click **Start Speaking (Mic)** and allow browser microphone permission. Speak naturally while watching live speech-to-text and the microphone signal meter.
   - Click **Stop & Save Audio** to review/play back your recorded voice clip or edit typed text.
   - Optionally type extra context into **Additional Comments or Clarifications (Optional)**.
   - Click **✓ Done with Question X** (or **✓ Done & Finish Interview** on the last question).
5. **Completion Screen:**
   - Save your **Interview Reference ID** (`INTV-XXXXXX`).
   - Your answers are transmitted securely to the Administrator. You will **never** see confidential scores or diagnostic reports on the participant screen.
