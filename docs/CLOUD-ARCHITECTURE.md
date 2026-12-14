# SystemForge — Cloud Architecture

This document describes how SystemForge itself is built and deployed on the
cloud, and which cloud computing concepts each part demonstrates.

Live deployment: <https://system-forge01.vercel.app/>

## 1. Deployment architecture

```mermaid
flowchart LR
    U[User's browser] -->|HTTPS| CDN[Vercel Edge Network / CDN<br/>static pages, JS, CSS]
    CDN --> FN[Vercel Serverless Functions<br/>/api/generate, /api/agent,<br/>/api/cloud, /api/market,<br/>/api/score, /api/council,<br/>/api/health]
    FN -->|HTTPS + API key| GROQ[Groq Cloud<br/>LLM inference API<br/>gpt-oss-120b]
    GH[GitHub repository] -->|push| CI[GitHub Actions CI<br/>lint, type-check, build,<br/>Docker image]
    GH -->|push to main| VD[Vercel Git integration<br/>build + deploy]
    VD --> CDN
    VD --> FN
    SEC[(Vercel encrypted<br/>environment variables<br/>GROQ_API_KEY)] -.-> FN
    U -->|HTTPS + JWT| SB[Supabase<br/>Auth · Postgres · Storage]
    SB --- PG[(Postgres<br/>projects table<br/>Row Level Security)]
    SB --- ST[(Object Storage<br/>reports bucket<br/>private PDFs)]
```

| Layer | Service | Service model |
|---|---|---|
| Static frontend (React pages) | Vercel Edge Network (global CDN) | PaaS |
| Backend API routes | Vercel Serverless Functions | FaaS (serverless) |
| AI inference | Groq Cloud API | SaaS / AI-as-a-Service |
| Secrets | Vercel environment variables (encrypted at rest) | PaaS |
| User accounts | Supabase Auth (email + password, JWT sessions) | IDaaS (identity as a service) |
| Project database | Supabase Postgres (`projects` table, JSONB) | DBaaS |
| PDF report storage | Supabase Storage (private `reports` bucket, signed URLs) | Object storage (STaaS) |
| Source control and CI | GitHub and GitHub Actions | SaaS |
| Portable runtime | Docker image (runs on AWS App Runner/ECS, Google Cloud Run, Azure Container Apps) | CaaS |

## 2. Cloud computing concepts demonstrated

| Concept | Where it shows up in the project |
|---|---|
| **Serverless computing (FaaS)** | Every `src/app/api/*/route.ts` runs as an on-demand function. There are no servers to manage, it scales to zero when idle and scales out automatically under load. |
| **Elasticity and auto-scaling** | Vercel starts more function instances when there are more concurrent requests. The Docker image is stateless, so any container platform can run N replicas behind a load balancer. |
| **CDN and edge delivery** | Static pages (`/`, `/create`) are prerendered at build time and served from edge locations close to the user. |
| **Stateless design** | The API keeps no state between requests. Project state lives in the browser and in Supabase, which is why horizontal scaling is trivial. |
| **Database as a Service** | Signed-in users' projects are saved to a managed Postgres database (Supabase) with automatic backups. There's no database server to run. |
| **Identity as a Service** | Sign-up and sign-in are delegated to Supabase Auth. The browser holds a short-lived JWT that is refreshed automatically. |
| **Authenticated APIs** | Login is compulsory. Every AI endpoint validates the caller's JWT with Supabase Auth (`src/lib/serverAuth.ts`) and returns HTTP 401 otherwise, so nobody can bypass the UI and spend the AI quota. |
| **Multi-tenancy and isolation** | Postgres Row Level Security (`supabase/schema.sql`) ensures that every query only ever sees the signed-in user's rows, even though all users share one table. |
| **Object storage and signed URLs** | PDF reports are uploaded to a private bucket under `<user id>/`. Sharing uses a signed URL that expires after 7 days. |
| **Containerisation** | A multi-stage `Dockerfile` produces a small, non-root image using Next.js standalone output. `docker-compose.yml` runs it locally. |
| **Health checks** | `GET /api/health` is used by the Docker `HEALTHCHECK`, and can also be used by load balancers, Kubernetes probes and uptime monitors. |
| **CI/CD (DevOps)** | `.github/workflows/ci.yml` lints, type-checks, builds and containerises every push. Vercel continuously deploys `main` to production and gives every pull request its own preview URL. |
| **Secrets management** | `GROQ_API_KEY` is only read server-side and stored as an encrypted environment variable, never in the code or the browser bundle. |
| **Multi-cloud portability** | The same Docker image runs on AWS, Azure or GCP without code changes, so there is no lock-in to Vercel. |
| **Consuming cloud AI services** | LLM inference is provided as a managed API (Groq), billed by tokens, with rate limits that the app handles explicitly (HTTP 429 → user-facing message). |
| **Infrastructure as Code** | The *Cloud Deployment Plan* feature generates Terraform (AWS) and Docker Compose files for any architecture the user designs. |
| **Cloud cost modelling** | The *Cloud Deployment Plan* compares monthly cost on AWS vs Azure vs GCP for every component. |
| **Shared responsibility model** | Each cloud plan lists what the provider secures and what the team must secure. |

## 3. Key feature: the Cloud Deployment Plan

The plan is generated automatically in the background as soon as an
architecture opens. Click **☁ Cloud Deployment Plan** in the workspace header
or side panel to see it. Clicking any component also shows its AWS, Azure and
GCP service in the side panel.

1. **Deployment plan (AI):** maps every component of the generated
   architecture to a concrete managed service on **AWS, Azure and Google
   Cloud**, tags each with its service model (IaaS / PaaS / SaaS / FaaS), and
   recommends a deployment model (public / private / hybrid / multi-cloud), a
   provider and a region close to Pakistan.
2. **Cost comparison:** monthly cost per component and in total for each
   provider, in USD and approximate PKR.
3. **Scaling strategy, security practices and the shared responsibility model**
   for that system.
4. **Infrastructure as Code (no AI needed):** a downloadable `main.tf`
   (Terraform for AWS: Amplify, API Gateway, ECR and App Runner, RDS, ElastiCache,
   SQS, S3, Secrets Manager, IAM) and a `docker-compose.yml` that runs every
   component locally as containers.

The cloud plan is also included in the report page and the PDF export.

### Cloud accounts and storage

- **Signing in is required** to use the app (email and password through Supabase Auth).
  The landing page is public, but creating, viewing and analysing architectures is not.
- Every project you create or analyse is **auto-saved** to Supabase Postgres
  (the workspace header shows ☁ Saved). **My Projects** lists them, and they
  open on any device.
- On the report page, **☁ Save & share link** uploads the PDF to Supabase
  Storage and gives a share link that expires after 7 days.


## 4. Running and deploying

### One-time Supabase setup
1. Create a project at supabase.com and copy the Project URL and the
   publishable (anon) key into `.env.local` and the Vercel env vars:
   `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
2. Open **SQL Editor → New query**, paste `supabase/schema.sql` and run it. This
   creates the `projects` table, the RLS policies and the `reports` bucket.
3. In **Authentication → URL Configuration**, set the Site URL to the
   production URL so confirmation emails link back to the app.

### Local (Node)
```bash
npm install
cp .env.example .env.local   # add GROQ_API_KEY + Supabase keys
npm run dev                  # http://localhost:3000
```

### Local (Docker)
```bash
docker compose --env-file .env.local up --build    # http://localhost:3000
curl localhost:3000/api/health
```

### Other clouds with the same image
```bash
# Google Cloud Run
gcloud run deploy systemforge --source . --region asia-south1 \
  --set-env-vars GROQ_API_KEY=... --allow-unauthenticated

# AWS App Runner / ECS: push the image to ECR, then create the service
docker build -t systemforge .
docker tag systemforge:latest <account>.dkr.ecr.<region>.amazonaws.com/systemforge:latest
docker push <account>.dkr.ecr.<region>.amazonaws.com/systemforge:latest
```

### Production (Vercel)
Every push to `main` deploys automatically. The configuration is three
environment variables: `GROQ_API_KEY`, `NEXT_PUBLIC_SUPABASE_URL` and
`NEXT_PUBLIC_SUPABASE_ANON_KEY`.

## 5. Platform features: load balancing, region, monitoring, rate limiting

| Feature | How it's used | Concept |
|---|---|---|
| **Managed load balancing** | Vercel's edge network routes each request to the nearest point of presence and spreads API traffic across as many function instances as the load needs. There's no load balancer to provision; it's part of the PaaS. | Load balancing, elasticity |
| **Region pinning** | `vercel.json` pins the functions to `hnd1` (Tokyo), the same region as the Supabase database (AWS `ap-northeast-1`), so the server-side auth check and rate-limit query are same-region round trips instead of trans-Pacific ones. | Data locality, latency |
| **Web Analytics** | `<Analytics />` in `src/app/layout.tsx` records page views and visitors without cookies. | Monitoring |
| **Speed Insights** | `<SpeedInsights />` reports real users' Core Web Vitals (LCP, INP, CLS) per page. | Performance monitoring |
| **Per-user rate limiting** | Every AI endpoint allows 40 requests per user per 10 minutes. The counter lives in Postgres (`supabase/rate-limit.sql`) because serverless instances share no memory, so an in-memory counter would be per-instance and easy to bypass. Over the limit the API returns HTTP 429 with a `Retry-After` header. | Protecting shared resources, distributed state |
| **DDoS mitigation** | Vercel's firewall automatically absorbs network-level attacks in front of the app. | Security |

Request path for an AI call:

```mermaid
sequenceDiagram
    participant B as Browser
    participant E as Vercel Edge (nearest PoP)
    participant F as Function (hnd1, auto-scaled)
    participant A as Supabase Auth + Postgres (Tokyo)
    participant G as Groq API
    B->>E: POST /api/cloud + Bearer JWT
    E->>F: route to an instance (load balanced)
    F->>A: validate JWT
    F->>A: consume_rate_limit()
    alt over limit
        F-->>B: 429 Retry-After
    else allowed
        F->>G: LLM request
        G-->>F: JSON plan
        F-->>B: 200 plan
    end
```

## 6. Scalability and limits

- **Bottleneck:** the upstream AI API (Groq free tier: 100k tokens/day). When it
  is exhausted the API returns HTTP 429 and the UI shows a clear message.
- **Scaling path:** a paid AI tier, response caching for repeated prompts (for
  example Redis), and rate limiting per client IP.
- **Cost at rest:** close to zero. Serverless functions and static hosting
  only bill for actual use.
