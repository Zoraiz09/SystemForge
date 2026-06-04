import type { CouncilArgument, CouncilVerdict } from "./types";

export interface CouncilMember {
  role: string; // short name shown in UI
  title: string;
  lens: string; // what they care about
  initials: string;
}

/** The standing council. Each speaks in order, seeing prior arguments. */
export const COUNCIL: CouncilMember[] = [
  {
    role: "CTO",
    title: "Chief Technology Officer",
    lens: "long-term architecture health, technical risk, maintainability, and team capability",
    initials: "CTO",
  },
  {
    role: "Cost Analyst",
    title: "Cost Analyst",
    lens: "budget, burn rate, and cost efficiency — reason in PKR for the Pakistani market where relevant",
    initials: "CA",
  },
  {
    role: "DevOps Lead",
    title: "DevOps Lead",
    lens: "operability, deployment, scaling, reliability, and on-call burden",
    initials: "DO",
  },
  {
    role: "Product Manager",
    title: "Product Manager",
    lens: "time-to-market, user value, and iteration speed",
    initials: "PM",
  },
];

export const CHIEF = {
  role: "Chief Architect",
  initials: "CHF",
};

export const SUGGESTED_QUESTIONS = [
  "Monolith or microservices for this system?",
  "SQL or NoSQL for the primary database?",
  "Build the MVP fast, or build it to scale from day one?",
  "Serverless functions or always-on containers?",
  "Build auth & payments in-house, or buy (Clerk / Stripe)?",
];

// ---- Prompts ----

export function memberSystem(role: string, lens: string): string {
  return `You are the ${role} on a software architecture review council. Your lens: ${lens}.

You are debating a single design decision with other council members. Take a CLEAR stance, ground it in the SPECIFIC system described, and be concise (2-4 sentences). If others have spoken, you may explicitly agree with or push back on them BY NAME. Do not hedge — the council needs decisive voices.

Return ONLY valid JSON: { "position": string (a 2-5 word stance, e.g. "Favors microservices" or "MVP-first"), "argument": string (2-4 sentences) }. No prose outside the JSON.`;
}

export function memberUser(params: {
  role: string;
  question: string;
  idea: string;
  summary: string;
  transcript: CouncilArgument[];
}): string {
  const { role, question, idea, summary, transcript } = params;
  const prior = transcript.length
    ? "Council so far:\n" +
      transcript
        .map((t) => `${t.role} (${t.position}): ${t.argument}`)
        .join("\n\n")
    : "You are the first to speak.";
  return `Decision under debate: "${question}"
Product idea: ${idea}
System summary: ${summary}

${prior}

Give your position as the ${role}.`;
}

export function verdictSystem(): string {
  return `You are the Chief Architect chairing an architecture review council. Weigh the members' arguments and deliver a decisive, balanced final verdict tailored to the specific system.

Return ONLY valid JSON: {
  "recommendation": string,   // one clear sentence — the actual decision
  "rationale": string,        // 2-3 sentences on why
  "tradeoffs": string[],      // 2-4 concrete things this choice gives up
  "conditions": string[]      // 2-3 "choose the alternative if ..." guidance
}. No prose outside the JSON.`;
}

export function verdictUser(params: {
  question: string;
  idea: string;
  summary: string;
  transcript: CouncilArgument[];
}): string {
  const { question, idea, summary, transcript } = params;
  return `Decision: "${question}"
Product idea: ${idea}
System summary: ${summary}

Council arguments:
${transcript.map((t) => `${t.role} (${t.position}): ${t.argument}`).join("\n\n")}

Deliver your verdict.`;
}

// ---- Mocks (used when no GROQ_API_KEY) ----

export function mockArgument(role: string): CouncilArgument {
  const map: Record<string, CouncilArgument> = {
    CTO: {
      role,
      position: "Favors modular monolith",
      argument:
        "For a system at this stage, a well-structured modular monolith keeps the codebase coherent and the team fast. We can extract services later once domain boundaries prove themselves under real load.",
    },
    "Cost Analyst": {
      role,
      position: "Cost-conscious",
      argument:
        "Microservices multiply infra and ops cost — multiple deployments, gateways, and monitoring. At early scale in Pakistan, a single deployment on ~Rs 10,000/mo hosting is far more defensible than a distributed bill.",
    },
    "DevOps Lead": {
      role,
      position: "Fewer moving parts",
      argument:
        "I'm with the Cost Analyst — every service is another thing to deploy, secure, and page someone for at 3am. Start with one service and a clean CI pipeline; add complexity only when a bottleneck forces it.",
    },
    "Product Manager": {
      role,
      position: "Ship fast",
      argument:
        "Speed to first users beats architectural purity right now. A monolith gets us to a testable product weeks sooner, and we can re-architect once we know which features actually matter.",
    },
  };
  return (
    map[role] ?? {
      role,
      position: "Pragmatic",
      argument: "A pragmatic, staged approach fits this system best.",
    }
  );
}

export function mockVerdict(question: string): CouncilVerdict {
  return {
    recommendation: `Start with a modular monolith for "${question.replace(/\?$/, "")}", and extract services only when scale demands it.`,
    rationale:
      "The council is aligned: at this stage, cohesion and speed outweigh the flexibility of distribution. A clean modular structure preserves the option to split later without paying the operational cost now.",
    tradeoffs: [
      "Less independent scaling of individual components early on",
      "A future extraction effort once boundaries are proven",
    ],
    conditions: [
      "Choose microservices now if multiple teams must ship independently",
      "Split out a service early if one workload has wildly different scaling needs",
    ],
  };
}
