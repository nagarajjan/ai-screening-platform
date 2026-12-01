# ☁️ Cloud & Server Deployment Guide: Vercel, HostGator, GCP, AWS & Azure

This production deployment guide details how to host and scale the **Generic, Domain-Category & Audience-Driven AI Screening & Diagnostic Platform** across **Vercel**, **HostGator (thenewgeninfotech.com)**, **Google Cloud Platform (GCP)**, **Amazon Web Services (AWS)**, and **Microsoft Azure**.

---

## 1. ⚡ Option 1: Vercel Deployment (Fastest & Recommended)

Vercel is the native serverless cloud platform built by the creators of Next.js. It requires zero infrastructure maintenance, automatically provisions SSL certificates, and auto-scales on demand.

### 1.1 Prerequisites
- A GitHub account with the repository pushed: `https://github.com/nagarajjan/ai-screening-platform`
- A Vercel account ([vercel.com](https://vercel.com)) connected to GitHub.

---

### 1.2 Step-by-Step Vercel Setup

1. **Import the Git Repository**:
   - Go to [vercel.com/new](https://vercel.com/new).
   - Under **Import Git Repository**, select your GitHub account and locate `nagarajjan/ai-screening-platform`.
   - Click **Import**.

2. **Configure Project Settings**:
   - **Project Name**: `ai-screening-platform` (or your choice).
   - **Framework Preset**: `Next.js` (automatically detected).
   - **Root Directory**: `./` (leave default).
   - **Build and Output Settings**:
     - *Build Command*: `npm run build` (configured with `next build --webpack`).
     - *Output Directory*: Next.js default (`.next`).

3. **Configure Environment Variables**:
   Expand the **Environment Variables** accordion and add:
   | Key | Recommended Value | Purpose |
   | :--- | :--- | :--- |
   | `FREEMODEL_API_KEY` | `fm_6862755161bf93512e9e4c3eca2bc85a94c8d281fb06cbe1` | FreeModel Gateway (Claude Haiku 5.5 / Sonnet / Llama) |
   | `ADMIN_PASSCODE` | *(Recommended — defaults to `admin2026`)* | Administrator passcode protecting `/owner`, `/owner/dashboard`, and `/report/*` |
   | `KV_REST_API_URL` & `KV_REST_API_TOKEN` | *(Recommended — auto-added via Vercel Storage -> Upstash Redis)* | Cross-device cloud database persistence for reports, sessions & campaigns |
   | `GEMINI_API_KEY` | *(Optional)* Your Google Gemini Key | Direct Google Gemini REST API & server audio transcription |
   | `OPENAI_API_KEY` | *(Optional)* Your OpenAI Key | Direct OpenAI GPT-4o API & Whisper audio transcription |
   | `GROQ_API_KEY` | *(Optional)* Your Groq API Key | Ultra-fast LPU inference & Whisper audio transcription |

4. **Enable Persistent Cloud Storage on Vercel (1-Click Setup)**:
   Because Vercel serverless functions have a read-only filesystem (`EROFS` on `/var/task`) and ephemeral `/tmp`, connect a free Redis store so outside customer reports save permanently and appear immediately in your Management Dashboard across all devices:
   - Open your Vercel project -> **Storage** tab -> **Browse Marketplace** -> **Upstash** (Serverless Redis).
   - Click **Add Integration** -> Select Free Tier -> Connect to your `ai-screening-platform` project.
   - Vercel automatically injects `KV_REST_API_URL` and `KV_REST_API_TOKEN` (or `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`).
   - Click **Redeploy** — the Dashboard will now display `Storage: Upstash / Vercel KV Persistent Store`!

5. **Deploy**:
   - Click the black **Deploy** button.
   - Vercel installs dependencies, compiles all static and dynamic pages, and deploys your serverless endpoints in ~30–45 seconds.
   - You will receive a live URL: `https://ai-screening-platform-*.vercel.app`.

---

### 1.3 Mapping Your Custom Domain (`screen.thenewgeninfotech.com`)

You can map your subdomain from HostGator directly to your Vercel deployment:

1. **Add Domain in Vercel**:
   - In your Vercel project dashboard, go to **Settings** -> **Domains**.
   - Type `screen.thenewgeninfotech.com` and click **Add**.
   - Vercel displays the required DNS record:
     - **Type**: `CNAME`
     - **Name / Host**: `screen`
     - **Value / Target**: `cname.vercel-dns.com`

2. **Add CNAME Record in HostGator (cPanel)**:
   - Log into your HostGator cPanel portal.
   - Navigate to **Domains** -> **Zone Editor** (or **DNS Zone Editor**).
   - Locate `thenewgeninfotech.com` and click **Manage** -> **+ Add Record**.
   - Enter:
     - **Type**: `CNAME`
     - **Name**: `screen.thenewgeninfotech.com.` (or `screen`)
     - **Record / Target**: `cname.vercel-dns.com.`
     - **TTL**: `14400` (or `Automatic`)
   - Click **Save Record**.

3. **Verification**:
   - Within 5–15 minutes, Vercel verifies the DNS record and automatically generates a free Let's Encrypt SSL certificate.
   - Your platform will be accessible at: `https://screen.thenewgeninfotech.com`!

---

## 2. 🌐 Option 2: HostGator Hosting (`thenewgeninfotech.com`)

If you prefer to host directly on HostGator infrastructure:

### 2.1 HostGator VPS / Dedicated Server (SSH + PM2)
If you have a Linux VPS or Dedicated server with HostGator:

1. **Connect via SSH**:
   ```bash
   ssh root@YOUR_HOSTGATOR_SERVER_IP
   ```
2. **Install Node.js 20 & PM2**:
   ```bash
   curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
   sudo apt-get install -y nodejs
   sudo npm install -g pm2
   ```
3. **Clone & Build the App**:
   ```bash
   cd /var/www
   git clone https://github.com/nagarajjan/ai-screening-platform.git
   cd ai-screening-platform
   npm install
   npm run build
   ```
4. **Create Production `.env`**:
   ```bash
   cat << 'EOF' > .env
   PORT=3000
   NODE_ENV=production
   FREEMODEL_API_KEY=fm_6862755161bf93512e9e4c3eca2bc85a94c8d281fb06cbe1
   EOF
   ```
5. **Launch with PM2**:
   ```bash
   pm2 start npm --name "ai-screening" -- start
   pm2 save
   pm2 startup
   ```
6. **Configure Nginx Reverse Proxy**:
   ```nginx
   server {
       server_name screen.thenewgeninfotech.com;
       location / {
           proxy_pass http://localhost:3000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_cache_bypass $http_upgrade;
       }
   }
   ```

### 2.2 HostGator cPanel Shared Hosting ("Setup Node.js App")
If your HostGator account is on a cPanel Shared Hosting plan:
1. In cPanel, navigate to **Software** -> **Setup Node.js App**.
2. Click **Create Application**:
   - **Node.js version**: `20.x`
   - **Application mode**: `Production`
   - **Application root**: `ai-screening-platform`
   - **Application URL**: `screen.thenewgeninfotech.com`
   - **Application startup file**: `node_modules/next/dist/bin/next` (Argument: `start`).
3. Deploy files via cPanel Git Version Control or File Manager.
4. Add environment variables under **Environment Variables**.
5. Click **Run NPM Install** -> Click **Restart**.

---

## 3. ☁️ Option 3: Google Cloud Platform (GCP) — Cloud Run

Cloud Run provides fully managed serverless containers with scale-to-zero pricing.

### 3.1 Containerize with Docker
Create `Dockerfile`:
```dockerfile
FROM node:20-alpine AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app
COPY package*.json ./
RUN npm ci

FROM node:20-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED 1
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV production
ENV PORT 3000
ENV HOSTNAME "0.0.0.0"

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/data ./data
COPY --from=builder --chown=nextjs:nodejs /app/.next ./.next
COPY --from=builder /app/node_modules ./node_modules

USER nextjs
EXPOSE 3000
CMD ["npm", "run", "start"]
```

### 3.2 Build & Deploy Command
```bash
# Set project
gcloud config set project YOUR_GCP_PROJECT_ID

# Build container in Google Artifact Registry
gcloud builds submit --tag gcr.io/YOUR_GCP_PROJECT_ID/ai-screening-platform:latest

# Deploy to Cloud Run
gcloud run deploy ai-screening-platform \
  --image gcr.io/YOUR_GCP_PROJECT_ID/ai-screening-platform:latest \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --port 3000 \
  --memory 1Gi \
  --cpu 1 \
  --set-env-vars FREEMODEL_API_KEY="fm_6862755161bf93512e9e4c3eca2bc85a94c8d281fb06cbe1"
```

---

## 4. ☁️ Option 4: Amazon Web Services (AWS) — AWS App Runner

AWS App Runner builds directly from your GitHub repository or ECR container image with automatic scaling and load balancing.

### 4.1 Deployment Steps
1. Navigate to **AWS Console** -> **AWS App Runner**.
2. Click **Create service**.
3. Under **Source**:
   - Choose **Source code repository** -> Connect GitHub -> select `nagarajjan/ai-screening-platform`, branch `main`.
4. Under **Build settings**:
   - **Runtime**: `Nodejs 20`
   - **Build command**: `npm install && npm run build`
   - **Start command**: `npm run start`
   - **Port**: `3000`
5. Under **Environment variables**:
   - Add `FREEMODEL_API_KEY`: `fm_6862755161bf93512e9e4c3eca2bc85a94c8d281fb06cbe1`.
6. Click **Create & Deploy**.

---

## 5. ☁️ Option 5: Microsoft Azure — Azure App Service (Linux)

### 5.1 Deployment Steps via Azure CLI
```bash
# Create Resource Group
az group create --name rg-ai-screening --location eastus

# Create App Service Plan (B1 basic or Free F1)
az appservice plan create --name plan-ai-screening --resource-group rg-ai-screening --sku B1 --is-linux

# Create Web App with Node 20
az webapp create --resource-group rg-ai-screening --plan plan-ai-screening --name screen-ai-app --runtime "NODE:20-lts"

# Configure Environment Variables
az webapp config appsettings set --resource-group rg-ai-screening --name screen-ai-app --settings \
  WEBSITE_NODE_DEFAULT_VERSION="~20" \
  PORT="3000" \
  FREEMODEL_API_KEY="fm_6862755161bf93512e9e4c3eca2bc85a94c8d281fb06cbe1"

# Deploy via GitHub Actions or Local Git
az webapp deployment source config --name screen-ai-app --resource-group rg-ai-screening \
  --repo-url https://github.com/nagarajjan/ai-screening-platform --branch main --manual-integration
```

---

## 6. 📊 Cloud Cost & Architecture Comparison

| Platform | Tier | Monthly Cost Estimate | Pros | Best For |
| :--- | :--- | :--- | :--- | :--- |
| **Vercel** | Hobby (Free) / Pro ($20) | **$0.00 / month** | Instant setup, zero maintenance, auto SSL, Next.js optimized | **Fastest, recommended production choice** |
| **HostGator** | Existing Plan | **$0.00 extra** | Uses your existing hosting account & `thenewgeninfotech.com` | If you want to keep everything in HostGator |
| **GCP Cloud Run** | Serverless | **~$0 - $5 / month** | Scales to 0, pay-per-request, fast APAC/US regions | Enterprise containerized microservices |
| **AWS App Runner** | Managed Container | **~$7 - $15 / month** | Full AWS ecosystem integration | AWS-native enterprise architectures |
| **Azure App Service** | B1 Basic | **~$12 / month** | Deep Active Directory/Azure integration | Enterprise corporate IT environments |
