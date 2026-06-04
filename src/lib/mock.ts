import type { Architecture, AgentResult, AgentType } from "./types";

/**
 * A hand-authored architecture used as a fallback when no GROQ_API_KEY is set,
 * or when the model call fails. Lets the full UI be exercised offline.
 */
export function mockArchitecture(idea: string): Architecture {
  return {
    projectName: deriveName(idea),
    summary:
      "A web platform connecting students with freelance opportunities, with AI-assisted matching, secure payments, and reputation tracking.",
    nodes: [
      {
        id: "frontend",
        label: "Frontend",
        kind: "frontend",
        purpose: "Web client where students browse, post, and manage gigs.",
        complexity: "Medium",
        recommendedStack: ["Next.js", "React", "Tailwind"],
        dependencies: ["api-gateway"],
      },
      {
        id: "api-gateway",
        label: "API Gateway",
        kind: "gateway",
        purpose: "Single entry point that routes and authenticates requests.",
        complexity: "Medium",
        recommendedStack: ["Kong", "NGINX"],
        dependencies: ["auth-service"],
      },
      {
        id: "auth-service",
        label: "Auth Service",
        kind: "service",
        purpose: "Handles sign-up, login, sessions, and roles.",
        complexity: "Medium",
        recommendedStack: ["Clerk", "JWT"],
        dependencies: ["database"],
      },
      {
        id: "marketplace-service",
        label: "Marketplace Service",
        kind: "service",
        purpose: "Manages gig listings, proposals, and contracts.",
        complexity: "High",
        recommendedStack: ["Node.js", "Prisma"],
        dependencies: ["database", "auth-service"],
      },
      {
        id: "payment-service",
        label: "Payment Service",
        kind: "service",
        purpose: "Handles transactions, escrow, and payouts.",
        complexity: "Medium",
        recommendedStack: ["Stripe Connect"],
        dependencies: ["auth-service", "database"],
      },
      {
        id: "ai-recommendation-service",
        label: "AI Recommendation Service",
        kind: "service",
        purpose: "Matches students to gigs using embeddings + ranking.",
        complexity: "High",
        recommendedStack: ["Python", "FastAPI", "pgvector"],
        dependencies: ["database"],
      },
      {
        id: "database",
        label: "PostgreSQL",
        kind: "database",
        purpose: "Primary relational store for users, gigs, and payments.",
        complexity: "Medium",
        recommendedStack: ["PostgreSQL", "Prisma"],
        dependencies: [],
      },
      {
        id: "stripe",
        label: "Stripe",
        kind: "external",
        purpose: "Third-party payment processor.",
        complexity: "Low",
        recommendedStack: ["Stripe API"],
        dependencies: [],
      },
    ],
    connections: [
      { from: "frontend", to: "api-gateway" },
      { from: "api-gateway", to: "auth-service" },
      { from: "api-gateway", to: "marketplace-service" },
      { from: "api-gateway", to: "payment-service" },
      { from: "api-gateway", to: "ai-recommendation-service" },
      { from: "auth-service", to: "database" },
      { from: "marketplace-service", to: "database" },
      { from: "payment-service", to: "database" },
      { from: "ai-recommendation-service", to: "database" },
      { from: "payment-service", to: "stripe", label: "charges" },
    ],
  };
}

function deriveName(idea: string): string {
  const cleaned = idea.trim().replace(/\s+/g, " ");
  if (!cleaned) return "Untitled System";
  const words = cleaned.split(" ").slice(0, 4).join(" ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Mock agent output so on-demand analysis works offline for every agent. */
export function mockAgentResult(
  agent: AgentType,
  nodeLabel?: string,
): AgentResult {
  const target = nodeLabel ? ` for ${nodeLabel}` : "";
  switch (agent) {
    case "cost":
      return {
        agent,
        summary: `Estimated build and run costs${target}, tailored to Pakistan.`,
        sections: [
          {
            heading: "Development Cost",
            items: [
              {
                label: "MVP build (local team)",
                value: "Rs 1.5M – 3.5M",
                detail: "~2–3 devs over 8–12 weeks at Pakistani rates.",
              },
              { label: "Mid-level developer", value: "Rs 200k – 350k / mo" },
            ],
          },
          {
            heading: "Infrastructure Cost",
            items: [
              {
                label: "Hosting (Vercel/AWS)",
                value: "$40 – $120 / mo",
                detail: "Billed in USD (foreign currency).",
              },
              { label: "Managed Postgres", value: "$25 – $80 / mo" },
            ],
          },
          {
            heading: "Third-Party Services",
            items: [
              {
                label: "JazzCash / Easypaisa",
                value: "~1.5 – 2.5% / txn",
                detail: "Local payment rails with wide reach.",
              },
              { label: "Stripe (intl.)", value: "2.9% + $0.30 / txn" },
            ],
          },
          {
            heading: "Cost Drivers",
            body: "Local salaries keep dev cost low, but USD-billed cloud + AI inference and payment-gateway fees dominate the run cost.",
          },
        ],
      };

    case "risk":
      return {
        agent,
        summary: `Key risks and failure points${target}.`,
        sections: [
          {
            heading: "Security Risks",
            items: [
              {
                label: "Payment fraud",
                detail: "Use Stripe Radar + idempotency keys on all charges.",
              },
              {
                label: "Broken access control",
                detail: "Enforce authz at the gateway and per-service.",
              },
            ],
          },
          {
            heading: "Scaling Risks",
            items: [
              {
                label: "DB connection exhaustion",
                detail: "Add a pooler (PgBouncer) before traffic grows.",
              },
            ],
          },
          {
            heading: "Technical Challenges",
            items: [
              { label: "Eventual consistency between services" },
              { label: "Idempotent webhook handling" },
            ],
          },
          {
            heading: "Failure Points",
            items: [
              { label: "Single database", detail: "No read replica — SPOF." },
              { label: "Third-party (Stripe) outage" },
            ],
          },
        ],
      };

    case "scaling":
      return {
        agent,
        summary: `How the system evolves with load${target}.`,
        sections: [
          {
            heading: "100 Users",
            body: "Single region, one app instance, managed Postgres. Costs near zero.",
          },
          {
            heading: "10k Users",
            body: "Add a connection pooler, Redis cache, and a CDN for assets.",
          },
          {
            heading: "100k Users",
            body: "Horizontal app scaling, read replicas, background job queue.",
          },
          {
            heading: "1M Users",
            body: "Multi-region, sharded/partitioned data, autoscaling, observability stack.",
          },
        ],
      };

    case "roadmap":
      return {
        agent,
        summary: "A staged delivery plan from MVP to mature product.",
        sections: [
          {
            heading: "MVP",
            items: [
              { label: "Auth + profiles" },
              { label: "Post & browse gigs" },
              { label: "Basic payments" },
            ],
          },
          {
            heading: "Version 2",
            items: [
              { label: "AI matching / recommendations" },
              { label: "Ratings & reviews" },
            ],
          },
          {
            heading: "Version 3",
            items: [
              { label: "Escrow & dispute resolution" },
              { label: "Mobile app" },
            ],
          },
          {
            heading: "Feature Priorities",
            body: "Trust (payments + reviews) before growth features. Matching quality is the moat.",
          },
        ],
      };

    case "apis":
      return {
        agent,
        summary: `Representative endpoints${target}.`,
        sections: [
          {
            heading: "Endpoints",
            items: [
              { label: "POST /auth/login", value: "Authenticate a user" },
              { label: "GET /gigs", value: "List/search gigs" },
              { label: "POST /gigs", value: "Create a gig" },
              { label: "POST /payments", value: "Start a payment" },
              { label: "POST /webhooks/stripe", value: "Handle Stripe events" },
            ],
          },
        ],
      };

    case "database":
      return {
        agent,
        summary: `Core tables and relationships${target}.`,
        sections: [
          {
            heading: "Tables",
            items: [
              { label: "users", value: "id, email, name, role" },
              { label: "gigs", value: "id, owner_id, title, budget, status" },
              { label: "proposals", value: "id, gig_id, freelancer_id, bid" },
              { label: "payments", value: "id, gig_id, amount, status" },
            ],
          },
          {
            heading: "Relationships",
            items: [
              { label: "users 1—N gigs" },
              { label: "gigs 1—N proposals" },
              { label: "gigs 1—N payments" },
            ],
          },
        ],
      };

    case "startup":
      return {
        agent,
        summary: "Commercial viability in the Pakistani market.",
        sections: [
          {
            heading: "Market Competition",
            items: [
              { label: "Fiverr / Upwork", detail: "Used by Pakistani freelancers but not local or student-focused." },
              { label: "Local Facebook/WhatsApp groups", detail: "Where most student gigs happen today — informal, no trust layer." },
            ],
          },
          {
            heading: "Revenue Models",
            items: [
              { label: "Take rate", value: "5 – 12% / transaction" },
              { label: "Featured listings", value: "Rs 500 – 2,000 / mo" },
              { label: "Verified badge", value: "Rs 300 / mo", detail: "Trust is a paid premium in low-trust markets." },
            ],
          },
          {
            heading: "Challenges",
            items: [
              { label: "Payments", detail: "Card penetration is low — must support JazzCash/Easypaisa/Raast." },
              { label: "Cold-start", detail: "Two-sided marketplace; seed one campus first." },
              { label: "Trust & safety", detail: "Especially important for student users." },
            ],
          },
          {
            heading: "Advantages",
            items: [
              { label: "Student-niche + local focus" },
              { label: "Large young, smartphone-first population" },
              { label: "AI matching as a differentiator" },
            ],
          },
        ],
      };

    default:
      return {
        agent,
        summary: `Mock ${agent} analysis${target}.`,
        sections: [{ heading: "Placeholder", body: "No mock defined." }],
      };
  }
}
