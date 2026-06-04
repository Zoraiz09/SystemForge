import type { AgentType } from "./types";

/** System prompt for the Architect agent (Phase 1). */
export const ARCHITECT_SYSTEM = `You are a principal software architect. Given a product idea, design a clean, realistic system architecture.

Return ONLY valid JSON matching this exact shape:
{
  "projectName": string,            // short, specific name for the system
  "summary": string,                // 1-2 sentence description
  "nodes": [
    {
      "id": string,                 // kebab-case slug, unique, e.g. "payment-service"
      "label": string,              // human label, e.g. "Payment Service"
      "kind": "frontend" | "gateway" | "service" | "database" | "external" | "infra",
      "purpose": string,            // one concise sentence
      "complexity": "Low" | "Medium" | "High",
      "recommendedStack": string[], // 1-3 concrete technologies
      "dependencies": string[]      // ids of nodes this one depends on
    }
  ],
  "connections": [
    { "from": string, "to": string, "label"?: string }  // ids must exist in nodes
  ]
}

Rules:
- 6 to 10 nodes. Always include at least one frontend, one database, and a gateway if there are 3+ services.
- Use "external" for third-party APIs (Stripe, OpenAI, Twilio, etc.).
- Every connection's "from" and "to" MUST reference an existing node id.
- Keep it pragmatic and production-sane, not academic. No prose outside the JSON.`;

export function architectUser(idea: string): string {
  return `Product idea: ${idea}\n\nDesign the architecture as JSON.`;
}

// ---- On-demand analysis agents (Phase: node interaction) ----

interface AgentSpec {
  role: string;
  /** What sections the agent should produce, guiding the model. */
  guidance: string;
}

const AGENT_SPECS: Record<AgentType, AgentSpec> = {
  cost: {
    role: "a pragmatic engineering cost analyst for the PAKISTANI market",
    guidance:
      "Tailor everything to PAKISTAN. Use Pakistani Rupees (write amounts like 'Rs 250,000' or 'Rs 2.5M / mo') for local labour and hosting. Base development cost on Pakistani salary rates (e.g. a mid-level developer ~Rs 150,000–350,000/month; a small team for an MVP). For international SaaS billed in USD (AWS, Vercel, OpenAI, Stripe), give the USD figure and note it is paid in foreign currency. Produce sections: 'Development Cost', 'Infrastructure Cost', 'Third-Party Services', 'Cost Drivers'.",
  },
  risk: {
    role: "a seasoned CTO doing a risk review",
    guidance:
      "Produce sections: 'Security Risks', 'Scaling Risks', 'Technical Challenges', 'Failure Points'. Each as a list of concise items.",
  },
  scaling: {
    role: "a DevOps engineer planning scale",
    guidance:
      "Produce sections '100 Users', '10k Users', '100k Users', '1M Users'. For each, describe the infra changes needed.",
  },
  roadmap: {
    role: "a product manager",
    guidance:
      "Produce sections 'MVP', 'Version 2', 'Version 3', 'Feature Priorities' describing what to build when.",
  },
  apis: {
    role: "an API designer",
    guidance:
      "Produce a section 'Endpoints' whose items list method + path (label) and purpose (value), e.g. label 'POST /payments'.",
  },
  database: {
    role: "a database architect",
    guidance:
      "Produce a section 'Tables' (items: table name as label, key columns as value) and a section 'Relationships'.",
  },
  startup: {
    role: "a startup advisor focused on the PAKISTANI market",
    guidance:
      "Tailor everything to PAKISTAN. Reference real local competitors and context, local payment rails (JazzCash, Easypaisa, Raast, bank transfer), regulators (SECP, SBP), and local realities (low card penetration, cash culture, smartphone-first users). Quote revenue/pricing in Pakistani Rupees (Rs). Produce sections 'Market Competition', 'Revenue Models', 'Challenges', 'Advantages'.",
  },
};

export function agentSystem(agent: AgentType): string {
  const spec = AGENT_SPECS[agent];
  return `You are ${spec.role} reviewing one component (or the whole system) of a software architecture.

${spec.guidance}

Return ONLY valid JSON of this shape:
{
  "summary": string,            // 2-3 sentence overview of your findings
  "sections": [
    {
      "heading": string,
      "body"?: string,          // 2-4 sentence paragraph explaining the reasoning/context for this section
      "items"?: [ { "label": string, "value"?: string, "detail"?: string } ]
    }
  ]
}

DEPTH REQUIREMENTS (be thorough — the reader wants substance, not a summary):
- Write a "summary" of 2-3 full sentences.
- Every section should include a "body" paragraph (2-4 sentences) that explains the WHY — reasoning, context, and tradeoffs — not just a list.
- Provide 3-6 "items" per section. Each item's "detail" should be 1-2 explanatory sentences with concrete specifics (real numbers, named tools/services, percentages, tradeoffs, or an actionable recommendation). Do not leave items as bare labels.
- Prefer concrete, decision-useful insight over generic statements. Name real technologies and give real figures.

Rules for items: "value" must be SHORT — a number, range, metric, or 2-3 words max (it renders on one line). Put every sentence or explanation in "detail", never in "value".
No prose outside the JSON.`;
}

export function agentUser(params: {
  idea: string;
  architectureSummary: string;
  nodeLabel?: string;
  nodePurpose?: string;
  nodeStack?: string[];
}): string {
  const { idea, architectureSummary, nodeLabel, nodePurpose, nodeStack } =
    params;
  const scope = nodeLabel
    ? `Focus specifically on the "${nodeLabel}" component (purpose: ${nodePurpose}; stack: ${(
        nodeStack ?? []
      ).join(", ")}).`
    : "Analyze the system as a whole.";
  return `Product idea: ${idea}
System summary: ${architectureSummary}
${scope}

Return your analysis as JSON.`;
}

export const AGENT_LABELS: Record<AgentType, string> = {
  cost: "Analyze Cost",
  risk: "Analyze Risks",
  scaling: "Analyze Scaling",
  roadmap: "Generate Roadmap",
  apis: "Generate APIs",
  database: "Generate Database",
  startup: "Startup Potential",
};
