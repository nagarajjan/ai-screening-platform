# ☁️ Cloud Deployment Guide: AWS, Microsoft Azure & Google Cloud (GCP)

This production deployment guide details how to host the **AI Screening & Diagnostic Platform** on the 3 major cloud hyperscalers: **AWS**, **Microsoft Azure**, and **Google Cloud Platform (GCP)**.

---

## 1. Universal Containerization (Dockerfile)

For all cloud providers, a containerized Docker build provides maximum reliability, isolated dependencies, and zero OS configuration drift.

### 1.1 Production Dockerfile
Create a file named `Dockerfile` in the root of the project:

```dockerfile
# Stage 1: Dependencies
FROM node:20-alpine AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app
COPY package*.json ./
RUN npm ci

# Stage 2: Builder
FROM node:20-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED 1
RUN npm run build

# Stage 3: Runner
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

### 1.2 `.dockerignore`
```text
.git
.next
node_modules
npm-debug.log
.env.local
.env*.local
```

---

## 2. Option A: Google Cloud Platform (GCP) — Cloud Run (Recommended)

Google Cloud Run is the most cost-effective and scalable choice for Next.js App Router applications with automatic HTTPS and scale-to-zero pricing.

### Prerequisites:
- Google Cloud CLI (`gcloud`) installed.
- GCP Project created with billing enabled.

### Step-by-Step Procedure:
1. **Authenticate with GCP**:
   ```bash
   gcloud auth login
   gcloud config set project YOUR_GCP_PROJECT_ID
   ```
2. **Enable Required APIs**:
   ```bash
   gcloud services enable run.googleapis.com artifactregistry.googleapis.com cloudbuild.googleapis.com
   ```
3. **Build and Deploy Directly to Cloud Run**:
   ```bash
   gcloud run deploy ai-screening-platform \
     --source . \
     --platform managed \
     --region us-central1 \
     --allow-unauthenticated \
     --port 3000 \
     --memory 2Gi \
     --cpu 2 \
     --set-env-vars="NODE_ENV=production,FREEMODEL_API_KEY=fm_your_key,GEMINI_API_KEY=AIzaSy_your_key,OPENAI_API_KEY=sk_your_key"
   ```
4. **Access Your Live URL**:
   Cloud Run outputs a permanent HTTPS address:
   `https://ai-screening-platform-xxxxxx-uc.a.run.app`

---

## 3. Option B: Amazon Web Services (AWS) — AWS App Runner

AWS App Runner is AWS's modern fully managed container platform. It requires zero infrastructure management and provisions SSL certificates automatically.

### Step-by-Step Procedure:

#### Approach 1: AWS Console (No CLI needed)
1. Push your repository to **GitHub** (public or private).
2. Open the **AWS App Runner Console** (`https://console.aws.amazon.com/apprunner`).
3. Click **"Create service"**:
   - **Source code repository**: Connect your GitHub repo.
   - **Branch**: `main`.
   - **Configuration**:
     - Runtime: `Node.js 20` (or `Container image`).
     - Build command: `npm ci && npm run build`.
     - Start command: `npm run start -- -p 8080`.
     - Port: `8080`.
4. **Environment Variables**:
   Add:
   - `FREEMODEL_API_KEY`: `fm_6862755161bf93512e9e4c3eca2bc85a94c8d281fb06cbe1`
   - `OPENAI_API_KEY`: `sk-...`
   - `GEMINI_API_KEY`: `AIza...`
5. Click **Create & Deploy**. App Runner generates your live HTTPS link (e.g. `https://xxxxxx.us-east-1.awsapprunner.com`).

#### Approach 2: AWS Elastic Container Registry (ECR) + ECS Fargate
```bash
# Authenticate Docker to AWS ECR
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin YOUR_AWS_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com

# Build and Push
docker build -t ai-screening-platform .
docker tag ai-screening-platform:latest YOUR_AWS_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/ai-screening-platform:latest
docker push YOUR_AWS_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/ai-screening-platform:latest
```

---

## 4. Option C: Microsoft Azure — Azure App Service / Container Apps

Azure App Service provides enterprise identity integration and automatic SSL.

### Step-by-Step Procedure:

1. **Install Azure CLI**:
   ```bash
   az login
   ```
2. **Create a Resource Group**:
   ```bash
   az group create --name ScreeningPlatformRG --location eastus
   ```
3. **Deploy as Node.js Web App**:
   ```bash
   # Create App Service Plan (B1 basic or P1V3 production)
   az appservice plan create --name ScreeningPlan --resource-group ScreeningPlatformRG --sku B1 --is-linux

   # Create Web App
   az webapp create --resource-group ScreeningPlatformRG --plan ScreeningPlan --name my-ai-screening-platform --runtime "NODE:20-lts"
   ```
4. **Configure Environment Variables in Azure**:
   ```bash
   az webapp config appsettings set --resource-group ScreeningPlatformRG --name my-ai-screening-platform --settings \
     NODE_ENV=production \
     PORT=3000 \
     FREEMODEL_API_KEY="fm_6862755161bf93512e9e4c3eca2bc85a94c8d281fb06cbe1" \
     OPENAI_API_KEY="sk-..."
   ```
5. **Deploy Code via Zip / Git**:
   ```bash
   az webapp deployment source config-zip --resource-group ScreeningPlatformRG --name my-ai-screening-platform --src build.zip
   ```
6. **Access Your Live URL**:
   Your app is active at:
   `https://my-ai-screening-platform.azurewebsites.net`

---

## 5. Domain & SSL Setup Checklist

Once deployed to your chosen cloud:
1. **Custom Domain**: Map `screen.yourcompany.com` in AWS Route 53, Azure Custom Domains, or GCP Cloud Domains.
2. **SSL / TLS**: All three clouds provide free managed SSL certificates.
3. **Persistence Volume**:
   - For high availability, mount an AWS EFS volume, Azure File Share, or Google Cloud Storage bucket to `/app/data` to ensure `data/db.json` and session reports persist across container restarts.
   - Alternatively, point database operations to a managed PostgreSQL / Supabase instance using `@/lib/db.ts`.

---

## 6. HostGator & Custom Domain Deployment Guide (e.g., `thenewgeninfotech.com`)

If you manage your own domain or hosting through **HostGator** (e.g., `www.thenewgeninfotech.com`), you can seamlessly attach the AI Screening Platform.

### 6.1 Recommended Architecture: Subdomain Mapping (`screen.thenewgeninfotech.com`)
This approach ensures your primary corporate website on HostGator remains untouched while the AI Screening Platform runs at enterprise performance with free automatic SSL.

1. **Deploy to Next.js Hosting (Vercel or Cloud Run)**:
   - Import your GitHub repository: `https://github.com/nagarajjan/ai-screening-platform`.
   - Add environment variable: `FREEMODEL_API_KEY=fm_6862755161bf93512e9e4c3eca2bc85a94c8d281fb06cbe1`.
   - In project settings, add custom domain: `screen.thenewgeninfotech.com`.
2. **Configure DNS in HostGator cPanel**:
   - Log in to **HostGator cPanel** -> Navigate to **Zone Editor** (or **DNS Management**).
   - Under `thenewgeninfotech.com`, click **+ CNAME Record**.
   - **Name**: `screen` (or `screen.thenewgeninfotech.com`).
   - **TTL**: `14400` (default).
   - **Record / Target**: `cname.vercel-dns.com` (or your cloud endpoint).
3. **Outcome**:
   Your platform is immediately accessible worldwide at:
   👉 **`https://screen.thenewgeninfotech.com/screen/ai-adoption-leader-2026`**

---

### 6.2 Hosting Directly on HostGator VPS / Dedicated Server (SSH + PM2)
If you have a Linux VPS or Dedicated server with HostGator:

1. **Connect to HostGator via SSH**:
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
5. **Launch with PM2 (Auto-Restart Daemon)**:
   ```bash
   pm2 start npm --name "ai-screening" -- start
   pm2 save
   pm2 startup
   ```
6. **Configure Nginx Reverse Proxy** (routes `screen.thenewgeninfotech.com` to port 3000):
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

---

### 6.3 Hosting via HostGator cPanel Shared Hosting ("Setup Node.js App")
If your HostGator account is on a cPanel Shared Hosting plan:

1. In cPanel, navigate to the **Software** section -> **Setup Node.js App**.
2. Click **Create Application**:
   - **Node.js version**: `20.x` (or latest available).
   - **Application mode**: `Production`.
   - **Application root**: `ai-screening-platform`.
   - **Application URL**: `screen.thenewgeninfotech.com` (create the subdomain first in cPanel -> Subdomains).
   - **Application startup file**: `node_modules/next/dist/bin/next` (Argument: `start`).
3. Upload the project files or pull via cPanel Git Version Control.
4. Add the `FREEMODEL_API_KEY` under **Environment Variables**.
5. Click **Run NPM Install** -> Click **Restart**.

