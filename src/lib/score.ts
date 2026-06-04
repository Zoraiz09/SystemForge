import type { Architecture, ArchitectureScore, ScoreDimension } from "./types";

/** The four dimensions the architect grades (matches the product spec). */
export const SCORE_DIMENSIONS = [
  "Scalability",
  "Security",
  "Maintainability",
  "Cost Efficiency",
] as const;

export const SCORE_SYSTEM = `You are a principal software architect grading a proposed system architecture. Be critical and realistic — most early architectures are not perfect, so use the full 0-100 range and justify low scores where deserved.

Grade these four dimensions, each 0-100:
- Scalability — can it grow with load without a rewrite?
- Security — auth, data protection, attack surface, payment/PII handling.
- Maintainability — clarity, coupling, team can evolve it.
- Cost Efficiency — sensible spend for the stage; no premature over-engineering.

Return ONLY valid JSON of this shape:
{
  "summary": string,            // 1-2 sentence overall verdict
  "dimensions": [
    { "name": "Scalability" | "Security" | "Maintainability" | "Cost Efficiency",
      "score": number,          // 0-100 integer
      "rationale": string }     // 1-2 sentences, specific to THIS system
  ],
  "recommendations": string[]   // 3-4 concrete changes that would raise the score most
}
Include exactly the four named dimensions. No prose outside the JSON.`;

export function scoreUser(idea: string, arch: Architecture): string {
  const components = arch.nodes
    .map(
      (n) =>
        `- ${n.label} (${n.kind}, ${n.complexity}; stack: ${n.recommendedStack.join(", ") || "n/a"})`,
    )
    .join("\n");
  return `Product idea: ${idea}
System summary: ${arch.summary}

Components:
${components}

Grade this architecture. Return JSON only.`;
}

export function gradeFor(n: number): string {
  if (n >= 90) return "A";
  if (n >= 80) return "B";
  if (n >= 70) return "C";
  if (n >= 60) return "D";
  return "F";
}

/** Clamp scores, force the four dimensions, and compute overall + grade. */
export function normalizeScore(raw: Partial<ArchitectureScore>): ArchitectureScore {
  const byName = new Map<string, ScoreDimension>();
  if (Array.isArray(raw?.dimensions)) {
    for (const d of raw.dimensions) {
      if (d && typeof d.name === "string") {
        byName.set(d.name.toLowerCase(), {
          name: d.name,
          score: clamp(Math.round(Number(d.score))),
          rationale: (d.rationale ?? "").toString(),
        });
      }
    }
  }
  const dimensions: ScoreDimension[] = SCORE_DIMENSIONS.map((name) => {
    const found = byName.get(name.toLowerCase());
    return (
      found ?? { name, score: 70, rationale: "No assessment returned." }
    );
  });
  const overall = Math.round(
    dimensions.reduce((s, d) => s + d.score, 0) / dimensions.length,
  );
  return {
    overall,
    grade: gradeFor(overall),
    summary: (raw?.summary ?? "").toString() || "Overall architecture assessment.",
    dimensions,
    recommendations: Array.isArray(raw?.recommendations)
      ? raw.recommendations.map(String).slice(0, 6)
      : [],
  };
}

function clamp(n: number): number {
  if (!Number.isFinite(n)) return 70;
  return Math.max(0, Math.min(100, n));
}

export function mockScore(): ArchitectureScore {
  return normalizeScore({
    summary:
      "A solid, pragmatic architecture for an early-stage product, with room to harden security and plan for scale.",
    dimensions: [
      {
        name: "Scalability",
        score: 74,
        rationale:
          "Service separation and a gateway help, but a single database with no read replica will bottleneck under load.",
      },
      {
        name: "Security",
        score: 66,
        rationale:
          "Auth is centralized, but payment/PII handling and per-service authorization need to be made explicit.",
      },
      {
        name: "Maintainability",
        score: 80,
        rationale:
          "Clear, well-named components with sensible boundaries that a small team can evolve.",
      },
      {
        name: "Cost Efficiency",
        score: 78,
        rationale:
          "Reasonable stack for the stage; watch third-party and AI-inference costs as usage grows.",
      },
    ],
    recommendations: [
      "Add a database read replica and a connection pooler before scaling traffic.",
      "Make payment and PII data flows explicit, with encryption and audit logging.",
      "Introduce a caching layer (Redis) for hot read paths.",
      "Define per-service authorization at the gateway, not just authentication.",
    ],
  });
}
