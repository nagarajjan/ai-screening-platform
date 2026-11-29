# 🧪 Step-by-Step Testing Guide

This guide outlines both automated test scripts and manual end-to-end verification workflows to validate every facet of the platform.

---

## 1. Automated Verification Test Suite

The platform includes several standalone automated test scripts in the root directory that can be executed at any time.

### 1.1 Test Multi-Model Configuration & API Integration
Verifies retrieval of models, active configuration, and API key handling.
```powershell
cd C:\Users\User\.gemini\antigravity\scratch\ai-screening-platform
node test-models.js
```
*Expected Output: `✅ Successfully fetched models!`, listing all 10 supported providers/models.*

### 1.2 Test Voice Pipeline & ASR Normalization
Tests audio endpoint ingestion, ASR acronym replacement, and silence handling.
```powershell
node test-voice-pipeline.js
```
*Expected Output: `✅ Voice pipeline endpoints responded successfully.`*

### 1.3 Test Campaign Blueprint Generation
Tests AI generation of multi-stage questions, 0-10 rubrics, and gatekeeper criteria for custom domains.
```powershell
node test-blueprint.js
```
*Expected Output: `✅ Successfully generated AI Blueprint with criteria and rubric scorecards.`*

### 1.4 Test Modality Switch & Session Persistence
Tests session initialization with `mode=voice` vs `mode=text`.
```powershell
node test-modality.js
```
*Expected Output: `✅ Modality initialization test passed.`*

---

## 2. Manual End-to-End Test Plan

### Test Case 1: AI Model Configuration & Provider Selection
1. **Navigate**: Open [http://localhost:3001/owner](http://localhost:3001/owner).
2. **Open Modal**: Click the **"🤖 AI Models & API Keys"** button in the header.
3. **Select Provider**: Choose **Google Gemini 2.5 Flash** or **OpenAI GPT-4o**.
4. **Enter Key**: Input a valid API key (or leave existing configured key).
5. **Test**: Click **"Test Connection"**. Confirm green success indicator.
6. **Save**: Click **"Save Configuration"**. Confirm alert confirms successful persistence.

---

### Test Case 2: Campaign Blueprint Creation
1. **Navigate**: Open [http://localhost:3001/owner](http://localhost:3001/owner).
2. **Fill Form**:
   - Slug: `senior-ai-architect-2026`
   - Title: `Senior Enterprise AI Architect`
   - Domain: `Engineering & Architecture`
   - Audience: `Senior Tech Leaders`
   - Criteria: `Distributed Systems (40%), LLM Deployment (30%), Security (30%)`
3. **Generate**: Click **"Generate AI Blueprint"**.
4. **Verify**:
   - 4 progressive questions are populated.
   - Each question contains clear 0-10 rubric guidelines.
   - ASR normalization pairs include domain acronyms (e.g. `LLM`, `RAG`, `API`).
5. **Publish**: Click **"Publish Campaign"**. Confirm campaign appears in campaigns list.

---

### Test Case 3: Candidate Voice Interview & Real Speech Capture
1. **Navigate**: Open [http://localhost:3001/screen/ai-adoption-leader-2026?mode=voice](http://localhost:3001/screen/ai-adoption-leader-2026?mode=voice).
2. **Audio Question**: Verify the question is spoken aloud automatically. Click **"🔊 Re-play Audio"** to confirm playback.
3. **Start Mic**: Click **"🎤 Start Speaking (Mic)"**.
4. **Speak**: Say out loud: *"In my previous role, I led enterprise AI adoption by implementing robust governance and scaling cross-functional pilots."*
5. **Verify On-Screen Typing**: Observe the spoken words typing out live in real time in the text box.
6. **Check Timer**: Verify the recording indicator shows `● Recording Active (Xs) LIVE` with incrementing seconds.
7. **Done Action**:
   - Button text should read: **`✓ Done with Question 1 (Next Question)`**.
   - Click the button.
   - Observe the microphone cleanly disengaging.
   - The question step advances to `Question 2 of 4`.
   - The progress bar increases to `50% Completed`.

---

### Test Case 4: Answer History Accordion
1. While on Question 2, scroll down below the answering box.
2. Click **"Your Submitted Answers for Reference (1)"**.
3. **Verify**:
   - Question 1 text is displayed.
   - Candidate's verbatim answer is displayed for reference.
   - Internal diagnostic scorecards and points are NOT revealed here.

---

### Test Case 5: Final Question Submission & Candidate Confidentiality
1. Answer remaining questions until reaching Question 4.
2. **Done Button Label**: Verify the button label switches to **`✓ Done & Finish Interview (Generate Report)`**.
3. Click the button.
4. **Verify Candidate Completion Screen**:
   - Phase shifts to `SUBMITTED`.
   - Green badge displays: `Screening Completed Successfully`.
   - Clear Interview ID is visible: e.g., `Interview Reference ID: INTV-XXXXXX` with **"Copy ID"** button.
   - Confidentiality notice is clearly visible explaining responses are routed to Management.
   - **Crucial Check**: Candidate sees **NO** scores, **NO** letter grades, **NO** red flags, and **NO** rubric ratings.

---

### Test Case 6: Management Dossier & Report Verification
1. **Navigate**: Open [http://localhost:3001/owner/dashboard](http://localhost:3001/owner/dashboard).
2. **Locate Session**: Verify the newly completed interview appears at the top of the table with matching `Interview ID`, date, and overall score.
3. **Open Report**: Click **"View Full Dossier"** (or open `http://localhost:3001/report/[sessionId]`).
4. **Verify Report Content**:
   - Executive Summary reflects the candidate's actual spoken answers.
   - Domain category correctly displays `Enterprise AI & Digital Transformation` (NOT clinical fallback).
   - Radar chart visualizes scores across all strategic pillars.
   - Question breakdown shows points awarded (0-10) and detailed positive/negative signals.
