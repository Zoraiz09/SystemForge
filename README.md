# SystemForge

**From idea to a cloud-ready blueprint.**

Describe the software you want to build. SystemForge designs its architecture,
maps every component to AWS, Azure and Google Cloud, compares what each will
cost, and generates the Terraform to deploy it — plus on-demand AI specialists
for risk, scaling, market competition, and more.

## Features

- **Cloud Deployment Plan (key feature)** — maps every component to AWS, Azure & Google Cloud
  services (IaaS/PaaS/SaaS/FaaS), compares monthly cloud costs, recommends a
  deployment model and region, and exports **Terraform** + **Docker Compose**.
- **AI Architect** — turns a one-line idea into a full system architecture.
- **Interactive canvas** — pan/zoom a live map of your system; click any node for
  its purpose, complexity, recommended stack, and dependencies.
- **On-demand agents** — Cost, Risk, Scaling, Roadmap, API, Database, and Startup
  analysis, run only when you ask (cost & market figures localized for Pakistan).
- **Architecture Council** — specialists debate a design decision (e.g. SQL vs
  NoSQL) and a Chief Architect delivers a verdict.
- **Market & Competition** — competitor breakdown, the market gap, and how to win.
- **Architecture Score** — graded on scalability, security, maintainability, cost.
- **PDF report** — download the full architecture + analyses as a PDF.
- **Cloud accounts** — sign in (Supabase Auth) and every project auto-saves to
  Supabase Postgres; PDF reports upload to Supabase Storage with a share link.

Signing in is required to use the app; the AI API routes reject requests
without a valid Supabase session (HTTP 401).

## Tech stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · Supabase ·
React Flow (`@xyflow/react`) · Zustand · Framer Motion · pdfmake ·
Groq (`openai/gpt-oss-120b`, configurable via `GROQ_MODEL`).

## Run locally

```bash
npm install
cp .env.example .env.local   # then paste your Groq key + Supabase keys
# one time: run supabase/schema.sql in the Supabase SQL editor
npm run dev                  # http://localhost:3000
```

Or with Docker:

```bash
docker compose --env-file .env.local up --build    # http://localhost:3000  (health: /api/health)
```

See [docs/CLOUD-ARCHITECTURE.md](docs/CLOUD-ARCHITECTURE.md) for the cloud
architecture, CI/CD pipeline and how to deploy the same image to AWS / GCP.

Get a free Groq API key at <https://console.groq.com/keys>.
Without a key, the app loads but every AI action shows
"AI is not configured."

## Deploy to Vercel

The only required configuration is one environment variable: **`GROQ_API_KEY`**.

### Option A — Vercel CLI

```bash
npm i -g vercel
vercel login
vercel            # first run links/creates the project (accept defaults)
vercel env add GROQ_API_KEY    # paste your key; choose Production (and Preview)
vercel --prod     # deploy
```

### Option B — GitHub + Vercel dashboard

1. Push this folder to a GitHub repo.
2. In Vercel, **New Project → Import** that repo (framework auto-detects as Next.js).
3. **Project Settings → Environment Variables**, add:
   - Name: `GROQ_API_KEY`  Value: _your key_  Environments: Production + Preview
4. **Deploy.** Vercel auto-deploys on every push afterwards.

### Notes

- The Groq key is used **server-side only** (inside `/api/*` routes), so it is
  never exposed to the browser. Never commit `.env.local` — it is gitignored.
- Groq's **free tier allows 100k tokens/day**. When that's exhausted the app
  shows a clear "Groq API limit reached" message (it does **not** fall back to
  fake data). Upgrade your Groq plan for higher limits.
