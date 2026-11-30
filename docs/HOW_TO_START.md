# 🚀 Quick Start Guide: Universal AI Screening & Diagnostic Platform

Welcome to the **Generic, Domain-Category & Audience-Driven AI Screening & Diagnostic Platform**. This guide provides everything you need to start the application, navigate to all roles (Administrator, Management, and Candidate/Customer), and run your first interview.

---

## 1. System Requirements & Prerequisites
- **Node.js**: v18.17.0+ or v20+ installed.
- **Package Manager**: `npm` (v9+) or `pnpm` (v8+).
- **Web Browser**: Google Chrome, Microsoft Edge, or Chromium-based browsers recommended (required for Web Speech API speech-to-text and voice playback).
- **Microphone**: Working system mic for Voice Mode testing (ensure browser mic permissions are enabled).
- **AI API Keys (Optional but Recommended)**: OpenAI (`sk-...`), Google Gemini (`AIza...`), Groq (`gsk_...`), or Anthropic (`sk-ant-...`). (If no key is supplied, platform provides built-in fallback mock intelligence).

---

## 2. Starting the Platform Server

### Option A: Running on Port 3001 (Recommended if Port 3000 is occupied)
```powershell
cd C:\Users\User\.gemini\antigravity\scratch\ai-screening-platform
npm run dev -- -p 3001
```
*The platform is currently already live and running in the background at: [http://localhost:3001](http://localhost:3001)*

### Option B: Running on Port 3000 (Default)
If port 3000 is free:
```powershell
cd C:\Users\User\.gemini\antigravity\scratch\ai-screening-platform
npm run dev
```
*(If port 3000 reports `EADDRINUSE`, check if another application is using it or run `netstat -ano | findstr :3000` to inspect).*

---

## 3. Core URLs & Navigation Map

| Role / Feature | Direct URL | Description |
| :--- | :--- | :--- |
| **Admin Campaign Creator** | [http://localhost:3000/owner](http://localhost:3000/owner) | Create new screening campaigns, generate blueprints, customize questions, configure AI models & API keys. |
| **Management Dashboard** | [http://localhost:3000/owner/dashboard](http://localhost:3000/owner/dashboard) | Monitor all candidate submissions, review confidential diagnostic scores, and view executive dossiers. |
| **Candidate Landing Page** | [http://localhost:3000/screen/ai-adoption-leader-2026](http://localhost:3000/screen/ai-adoption-leader-2026) | Choose between **Voice Interview (Mic)** or **Text Interview (Keyboard)** mode. |
| **Voice Interview Mode** | [http://localhost:3000/screen/ai-adoption-leader-2026?mode=voice](http://localhost:3000/screen/ai-adoption-leader-2026?mode=voice) | High-fidelity voice screening: question read aloud, live mic transcription, on-screen typing, progress pills, Done button. |
| **Personalized Candidate Link** | [http://localhost:3000/screen/ai-adoption-leader-2026?name=Alice+Smith&email=alice@acme.com&mode=voice](http://localhost:3000/screen/ai-adoption-leader-2026?name=Alice+Smith&email=alice@acme.com&mode=voice) | Pre-fills candidate name and email, greeting them directly and binding their dossier upon completion. |
| **Text Interview Mode** | [http://localhost:3000/screen/ai-adoption-leader-2026?mode=text](http://localhost:3000/screen/ai-adoption-leader-2026?mode=text) | Traditional text/keyboard interview with question progression. |
| **Confidential Dossier Report** | [http://localhost:3000/report/[sessionId]](http://localhost:3000/report/INTV-623010) | Full diagnostic report with radar chart, rubric scorecards, and management synthesis (Admin access only). |

---

## 5. Sharing Links with Outside Customers

1. **Instant Global Public Access (Cloudflare Tunnel)**:
   ```powershell
   npx cloudflared tunnel --url http://localhost:3000
   ```
   Generates a live public HTTPS address (e.g. `https://xyz.trycloudflare.com/screen/ai-adoption-leader-2026`) accessible anywhere in the world on iOS, Android, and PC.
2. **Local Office Wi-Fi**:
   Share `http://192.168.0.4:3000/screen/ai-adoption-leader-2026`.
3. **Cloud Production Hosting (AWS / Azure / GCP)**:
   Refer to the comprehensive [Cloud Deployment Guide](file:///C:/Users/User/.gemini/antigravity/scratch/ai-screening-platform/docs/CLOUD_DEPLOYMENT.md).

---

## 4. 60-Second Walkthrough

1. **Configure Your Preferred AI Model**:
   - Visit [http://localhost:3001/owner](http://localhost:3001/owner).
   - Click the **"🤖 AI Models & API Keys"** button in the header.
   - Choose your preferred model (e.g., **OpenAI GPT-4o**, **Google Gemini 2.5 Flash**, or **Meta Llama 3.3 via Groq**).
   - Enter your API Key, test the connection, and click **Save Configuration**.

2. **Launch an Interview as a Candidate**:
   - Open [http://localhost:3001/screen/ai-adoption-leader-2026?mode=voice](http://localhost:3001/screen/ai-adoption-leader-2026?mode=voice).
   - Click **"Allow"** when the browser asks for microphone access.
   - Listen as the system reads the question out loud (click "Re-play Audio" anytime if needed).
   - Click **"Start Speaking (Mic)"** and speak your answer. Observe words typing live on screen!
   - Click **"✓ Done with Question 1"** to submit and proceed to the next question.
   - Complete all questions and click **"✓ Done & Finish Interview"**.

3. **Candidate Completion Screen**:
   - The candidate receives a clear confirmation with their unique **Interview Reference ID** (e.g. `INTV-6B18DE`).
   - Notice: **No scores or confidential evaluation rubrics are shown to the candidate.**

4. **Review Report as Management**:
   - Visit [http://localhost:3001/owner/dashboard](http://localhost:3001/owner/dashboard).
   - Click **"View Full Dossier"** for the completed interview session.
   - Review executive summary, category radar chart, strengths/flags, and question-by-question scoring breakdown.
