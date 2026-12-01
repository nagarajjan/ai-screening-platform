# 🧪 Step-by-Step Verification & Testing Guide

Follow this end-to-end test plan to verify security boundaries, PII masking, voice recording, per-screening Ollama/Cloud binding, and report analytics.

---

## 1. Automated Build & TypeScript Verification
```powershell
cd C:\Users\User\.gemini\antigravity\scratch\ai-screening-platform
npm run build
```
*Expected Output:* Exits with code `0`, compiling all 17 static/dynamic pages and API routes with zero TypeScript errors.

---

## 2. Manual End-to-End Test Cases

### TC-01: Administrator-Only Access Gate
1. Open `/owner` and `/owner/dashboard` in a fresh Incognito browser window.
2. **Verify:** Both routes display the **Administrator Verification Required** passcode screen.
3. Verify unauthenticated `GET /api/sessions` returns HTTP `401`.
4. Enter the Admin passcode (`admin2026` or your custom `ADMIN_PASSCODE`) and submit.
5. **Verify:** Workspace unlocks and displays **Administrator Verified** in the top-right bar.

---

### TC-02: 1-Click Template Loading & Model Binding (Ollama / Cloud)
1. Inside `/owner`, click the **Healthcare / Clinical Privacy Screener (Ollama)** template (or **Candidate & Leadership Interview**).
2. **Verify:** Domain, Audience, Objective, PII settings, Gatekeepers, and Questions auto-populate immediately.
3. Under **Step 8 (Tie AI Model to This Screening)**:
   - Select `Ollama Local — Llama 3 (8B)` (or a paid cloud model like `Claude Haiku 5.5` / `GPT-4o`).
   - Verify the Ollama Tag and Endpoint URL fields appear cleanly when Ollama is selected.
4. Under **Step 9 (Top Intake Fields & PII Privacy Shield)**:
   - Confirm `Email`, `Age`, `Country` are required, and verify `Phone`, `Race`, and `Hide PII in AI & Shared Reports` checkboxes toggle cleanly.
5. Click **Publish & Generate Audience Link** and copy the **Voice Interview Link** (`?mode=voice`).

---

### TC-03: Candidate Portal Isolation, Top PII Intake & Voice Recording
1. Open the copied shared link in a separate Incognito window (simulating an outside customer/candidate).
2. **Verify Navigation Isolation:**
   - Top header shows ONLY `Participant Screening Portal` and `Confidential Session • Results Admin-Only` (NO links to `/owner` or `/owner/dashboard`).
3. **Verify Top PII Intake Card:**
   - Complete **Email Address** (required), **Age** (required), **Country** (required), plus optional **Phone** and **Race**.
   - Ensure **Hide My PII (Privacy Masking Active)** is checked.
4. Complete Stage 1 Gatekeeper, check consent, and click **Continue to Voice Interview**.
5. **Test Voice Recording & Additional Comments:**
   - Click **Start Speaking (Mic)** and allow microphone permission.
   - Speak an answer: confirm the live microphone signal meter animates and words appear in the answer textarea.
   - Click **Stop & Save Audio**: verify the `<audio controls>` player appears so you can replay your voice clip.
   - Type a brief note in **Additional Comments or Clarifications (Optional)**.
   - Click **✓ Done with Question 1**.
   - Confirm **NO** points (`+25 pts`), **NO** rubric criteria, and **NO** Live Digested Insights sidebar are visible to the candidate.
6. Complete the remaining questions and finish the interview.
7. **Verify Completion Screen:**
   - Displays `Interview Submitted Successfully` and `Interview Reference ID: INTV-XXXXXX`.
   - **Zero** scores, **zero** report links, and **zero** Admin Dashboard buttons appear.
   - Try navigating manually to `/report/INTV-XXXXXX` from this candidate Incognito window: verify it blocks access (`Access Restricted — Administrator Verification Required`).

---

### TC-04: Admin Report Dashboard, Graphs, PII Masking, Verification & Sharing
1. Return to your authenticated **Administrator** browser at `/owner/dashboard`.
2. Locate the newly completed `INTV-XXXXXX` session and click **View Report**.
3. **Verify Top Analytics Dashboard & Graphs:**
   - Confirm the 4 KPI cards (**AI Fit Score**, **Rubric Score**, **Evidence Signals**, **Questions & Mode**) render at the top.
   - Confirm the 3 Recharts graphs render cleanly above the text sections: **Competency Radar Chart**, **Question Scoring Bar Chart**, and **Positive vs. Risk Signal Balance Donut**.
4. **Verify PII Masking & Admin Reveal:**
   - Confirm Email (`na••••@...`) and Phone (`••••1234`) and Race (`Protected (Hidden)`) are masked by default.
   - Click **Admin: Reveal PII** to verify Administrator can inspect full demographics, then click **Hide / Mask PII**.
5. **Verify Report Approval:**
   - In **Administrator Report Verification Control**, enter your name and note, then click **Verify & Approve Report**. Confirm the green **Verified by ...** badge appears.
6. **Verify Multi-Channel Sharing & Downloads:**
   - Click **Share to Interested Party** -> **Copy Secure Link**.
   - Open that `?shareToken=...` link in Incognito: verify the stakeholder can read the report & graphs in **Read-Only** mode with **PII masked**, and **cannot** navigate to `/owner` or `/owner/dashboard`.
   - Test **Print / PDF**, **Markdown**, **CSV**, and **JSON** downloads.
