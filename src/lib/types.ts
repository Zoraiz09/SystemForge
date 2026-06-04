// Core data model for SystemForge.
// The Architect agent produces an `Architecture`. Everything else (canvas,
// side panel, on-demand agents, persistence) is built on top of it.

export type NodeKind =
  | "frontend"
  | "gateway"
  | "service"
  | "database"
  | "external"
  | "infra";

export type Complexity = "Low" | "Medium" | "High";

export interface ArchNode {
  /** Stable slug id, e.g. "payment-service". Used by connections + dependencies. */
  id: string;
  /** Human label, e.g. "Payment Service". */
  label: string;
  kind: NodeKind;
  /** One-line description of what this component does. */
  purpose: string;
  complexity: Complexity;
  /** Recommended technologies for this component, e.g. ["Stripe"]. */
  recommendedStack: string[];
  /** ids of other nodes this one depends on. */
  dependencies: string[];
}

export interface ArchConnection {
  from: string; // node id
  to: string; // node id
  label?: string;
}

export interface Architecture {
  projectName: string;
  summary: string;
  nodes: ArchNode[];
  connections: ArchConnection[];
}

// ---- On-demand agents ----

export type AgentType =
  | "cost"
  | "risk"
  | "scaling"
  | "roadmap"
  | "apis"
  | "database"
  | "startup";

/** Generic, render-agnostic shape every analysis agent returns. */
export interface AgentResultItem {
  label: string;
  value?: string;
  detail?: string;
}

export interface AgentSection {
  heading: string;
  body?: string;
  items?: AgentResultItem[];
}

export interface AgentResult {
  agent: AgentType;
  summary: string;
  sections: AgentSection[];
}

// ---- Architecture Council (multi-agent debate) ----

export interface CouncilArgument {
  role: string; // e.g. "CTO"
  position: string; // short stance label, e.g. "Favors microservices"
  argument: string; // 2-4 sentences
}

export interface CouncilVerdict {
  recommendation: string; // the decision, one sentence
  rationale: string; // 2-3 sentences
  tradeoffs: string[]; // what this choice gives up
  conditions: string[]; // when to choose the alternative instead
}

// ---- Market & Competition Analysis ----

export interface Competitor {
  name: string;
  category: string; // short tag, e.g. "Local", "Global", "Indirect"
  description: string; // one sentence on what they do
  strengths: string[];
  weaknesses: string[];
}

export interface MarketAnalysis {
  overview: string; // 2-3 sentence market context
  marketSize: string; // short phrase, e.g. "Growing, smartphone-first"
  competitors: Competitor[];
  gap: string; // the opening this product can exploit
  differentiation: string[]; // how THIS product can stand out
  threatLevel: "Low" | "Moderate" | "High" | string;
  threatRationale: string; // why the competition is (or isn't) tough
}

// ---- Architecture Score ----

export interface ScoreDimension {
  name: string; // e.g. "Scalability"
  score: number; // 0-100
  rationale: string; // 1-2 sentences
}

export interface ArchitectureScore {
  overall: number; // 0-100 (average of dimensions)
  grade: string; // A | B | C | D | F (derived from overall)
  summary: string; // 1-2 sentence verdict
  dimensions: ScoreDimension[];
  recommendations: string[]; // concrete ways to raise the score
}

// ---- Persistence ----

export interface Project {
  id: string;
  name: string;
  idea: string;
  architecture: Architecture;
  /** Cached agent results keyed by `${nodeId}:${agentType}` (or `__global__:${agentType}`). */
  analyses: Record<string, AgentResult>;
  /** Cached market & competition analysis (system-level, computed on demand). */
  marketAnalysis?: MarketAnalysis;
  /** Cached architecture score (system-level, computed on demand). */
  score?: ArchitectureScore;
  createdAt: number;
  updatedAt: number;
}
