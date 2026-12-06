# Multi-Environment Vercel Hosting & Multi-User Workspace Guide

DiagnosticOS supports **two levels of isolation** depending on whether you want completely separate cloud deployments (Environment A vs. Environment B on Vercel) or multiple isolated teams inside one shared deployment (**Super User + Normal Users**).

---

## Part 1: Hosting 2+ Independent Environments on Vercel (Separate Reports, Access & AI Tokens)

Use this setup when two clients, business units, or environments (`Production A` vs. `Production B` / `Sandbox`) need **100% separated databases, URLs, admin passcodes, and billing**.

### Isolation Architecture Overview

| Resource | Environment 1 (e.g., Client A / Main) | Environment 2 (e.g., Client B / Separate Team) |
| :--- | :--- | :--- |
| **Git Source** | `https://github.com/nagarajjan/ai-screening-platform` (`main`) | Same repo (`main` or dedicated branch) |
| **Vercel Project** | Project 1 (e.g., `ai-screening-env-a`) | Project 2 (e.g., `ai-screening-env-b`) |
| **Persistent Storage** | Upstash Redis DB #1 (`KV_REST_API_URL`, `KV_REST_API_TOKEN`) | Upstash Redis DB #2 (separate `KV_REST_API_URL`, `KV_REST_API_TOKEN`) |
| **Root Admin Passcode** | Unique `ADMIN_PASSCODE` & `ADMIN_AUTH_SECRET` | Unique `ADMIN_PASSCODE` & `ADMIN_AUTH_SECRET` |
| **AI Model Keys** | Env 1 API keys (`OPENAI_API_KEY`, `GEMINI_API_KEY`, etc.) | Env 2 API keys (independent billing) |
| **Live Domain** | `https://env-a.vercel.app` or `screen-a.yourdomain.com` | `https://env-b.vercel.app` or `screen-b.yourdomain.com` |

> **Important (Why Upstash Redis Is Required on Vercel):** Without `KV_REST_API_URL` + `KV_REST_API_TOKEN` (or `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`), Vercel writes to temporary `/tmp/ai-screening-data/db.json`, which is wiped whenever serverless containers recycle or redeploy. Connecting a **separate Upstash Redis database** to each Vercel project makes reports and user accounts permanent and completely isolated between environments.

---

### Method A: Step-by-Step Setup via Vercel Dashboard (Works From Any Browser)

1. **Create Environment 1:**
   - Go to **[vercel.com/new](https://vercel.com/new)** -> select `nagarajjan/ai-screening-platform`.
   - Name the project (for example `ai-screening-env-a`).
   - Expand **Environment Variables** and add:
     - `ADMIN_PASSCODE` = `<strong-passcode-for-env-a>`
     - `ADMIN_AUTH_SECRET` = `<random-32-char-secret-a>`
     - Your AI key(s): `FREEMODEL_API_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY`, `GROQ_API_KEY`, or `ANTHROPIC_API_KEY`.
   - Click **Deploy**.
   - Open Project 1 -> **Storage** -> **Browse Marketplace** -> **Upstash** (Free Tier Serverless Redis) -> connect to Project 1 -> **Redeploy** so `KV_REST_API_URL` and `KV_REST_API_TOKEN` become active.

2. **Create Environment 2 (Completely Separate):**
   - Return to **[vercel.com/new](https://vercel.com/new)** -> import the **same** GitHub repository again.
   - Name it differently (for example `ai-screening-env-b`).
   - Add **different** secrets:
     - `ADMIN_PASSCODE` = `<strong-passcode-for-env-b>`
     - `ADMIN_AUTH_SECRET` = `<random-32-char-secret-b>` *(must differ from Env A so session cookies cannot cross environments)*
     - Environment B's own AI keys.
   - Click **Deploy**.
   - Open Project 2 -> **Storage** -> **Upstash** -> create/connect a **brand-new Upstash Redis database** (never reuse Env A's Redis DB) -> **Redeploy**.

3. **Verify Persistent Storage in Both Environments:**
   - Open `/owner/dashboard` in each environment and confirm the header pill displays:
     `Storage: Upstash / Vercel KV Persistent Store`.

---

### Method B: Managing & Deploying Multiple Environments From Any Machine via Vercel CLI

Suppose you have this codebase on a new Windows, macOS, or Linux desktop and want to push to **Environment 1** or **Environment 2** from the terminal:

1. **Clone and install dependencies:**
   ```powershell
   git clone https://github.com/nagarajjan/ai-screening-platform.git
   cd ai-screening-platform
   npm install
   ```

2. **Keep separate local folder copies OR swap the `.vercel` link cleanly:**
   - **Cleanest approach (two folders on your desktop):**
     - `C:\Projects\screening-env-a` linked to Project A (`npx vercel link --project ai-screening-env-a`)
     - `C:\Projects\screening-env-b` linked to Project B (`npx vercel link --project ai-screening-env-b`)
   - Each folder can also pull its own local `.env.local` for local testing (`npx vercel env pull .env.local`).
   - Run `npx vercel --prod --yes` inside whichever folder you want to deploy.

3. **Vercel Hobby Git Author Check:**
   - If using Git-triggered deployments on a private GitHub repo on Vercel Hobby, ensure your local Git email matches your GitHub account owner email (`git config user.name "..."` / `git config user.email "..."`) before pushing.

4. **Optional Custom Subdomains:**
   - In each Vercel project -> **Settings -> Domains**, add e.g. `team-a.yourdomain.com` (Project A) and `team-b.yourdomain.com` (Project B), then create matching `CNAME` records in your DNS pointing to `cname.vercel-dns.com`.

---

## Part 2: Managing Super User & Normal Users Inside a Single Environment

Inside any deployed DiagnosticOS environment (or local instance), role-based access control (**RBAC**) separates **Super Users** from **Normal Users**:

### Roles Overview

| Capability | Super User (`SUPER_ADMIN`) | Normal User (`USER`) |
| :--- | :--- | :--- |
| **Login Method** | **Super Admin Key** (`ADMIN_PASSCODE`) or `SUPER_ADMIN` email/password | **Team User Login** (Email + Password created by Super User) |
| **User Management** | Create/disable/delete users, reset passwords, assign roles | No access |
| **Campaigns / Screens** | Create own & view/manage **all users'** screens | Create, edit & delete **only their own** screens |
| **Team Sharing** | Share any screen & review all team invites | Share **their own** screens with their team/participants |
| **AI Models & Tokens** | Manage global platform models & keys | Save **personal encrypted AI tokens** (`My AI Models & Tokens`) used automatically for their own screens |
| **Reports & Verification** | View, filter by owner, verify, export & share **all reports** | View, verify, export & share **only reports from their own screens** |

### Step-by-Step Workflow

1. **Super User Sign In & User Creation:**
   - Open `/owner` or `/owner/dashboard` -> switch to **Super Admin Key** tab -> unlock with `ADMIN_PASSCODE` (default `admin2026`).
   - Click **Manage Users** in the top toolbar.
   - Enter **Full Name**, **Email**, **Team / Dept**, **Password** (min 6 chars), choose **Normal User (Own Screens & Tokens)**, and click **Create User Account**.

2. **Normal User Saves Personal AI Tokens & Creates Screens:**
   - The Normal User opens `/owner` or `/owner/dashboard` and signs in under **Team User Login** with their Email + Password.
   - Click **My AI Models & Tokens**, enter their own API key(s) (OpenAI, Google Gemini, Groq, Anthropic, FreeModel, or local Ollama URL), test connectivity, and click **Save & Activate Model**. Tokens are stored encrypted on the server (`AES-256-GCM`) and masked in the UI.
   - Load any template (e.g., **Market, Customer & Competitive Strategy Survey**) or build a custom screen, publish it, and share the generated `/screen/<slug>` link with their team/respondents.
   - When participants complete the screen, evaluations and reports run on the Normal User's own saved AI tokens and appear strictly inside that Normal User's dashboard (and the Super User's global command center).
