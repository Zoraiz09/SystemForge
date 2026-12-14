import { NextResponse } from "next/server";
import { guardApi } from "@/lib/serverAuth";
import { ARCHITECT_SYSTEM, architectUser } from "@/lib/prompts";
import { groqJSON, hasGroq, describeAiError } from "@/lib/groq";
import type { Architecture, ArchNode, NodeKind } from "@/lib/types";

const KINDS: NodeKind[] = [
  "frontend",
  "gateway",
  "service",
  "database",
  "external",
  "infra",
];

export async function POST(req: Request) {
  const unauthorized = await guardApi(req, "generate");
  if (unauthorized) return unauthorized;

  let idea = "";
  try {
    const body = await req.json();
    idea = (body?.idea ?? "").toString().trim();
  } catch {
    /* ignore */
  }

  if (!idea) {
    return NextResponse.json({ error: "Missing idea" }, { status: 400 });
  }

  if (!hasGroq()) {
    const info = describeAiError(undefined);
    return NextResponse.json(
      { error: info.message, rateLimited: info.rateLimited },
      { status: info.status },
    );
  }

  try {
    const raw = await groqJSON<Architecture>(
      ARCHITECT_SYSTEM,
      architectUser(idea),
      { temperature: 0.4, maxTokens: 2048 },
    );
    const architecture = normalize(raw, idea);
    if (!architecture.nodes.length) {
      throw new Error("Model returned no components");
    }
    return NextResponse.json({ architecture, source: "groq" });
  } catch (err) {
    console.error("generate failed:", err);
    const info = describeAiError(err);
    return NextResponse.json(
      { error: info.message, rateLimited: info.rateLimited },
      { status: info.status },
    );
  }
}

/** Coerce model output into a valid Architecture; drop dangling connections. */
function normalize(raw: Architecture, idea: string): Architecture {
  const nodesIn = Array.isArray(raw?.nodes) ? raw.nodes : [];

  const nodes: ArchNode[] = nodesIn.map((n, i) => ({
    id: slug(n?.id || n?.label || `node-${i}`),
    label: (n?.label || n?.id || `Node ${i + 1}`).toString(),
    kind: KINDS.includes(n?.kind as NodeKind) ? (n.kind as NodeKind) : "service",
    purpose: (n?.purpose || "").toString(),
    complexity: ["Low", "Medium", "High"].includes(n?.complexity as string)
      ? n.complexity
      : "Medium",
    recommendedStack: Array.isArray(n?.recommendedStack)
      ? n.recommendedStack.map(String).slice(0, 5)
      : [],
    dependencies: Array.isArray(n?.dependencies)
      ? n.dependencies.map((d) => slug(String(d)))
      : [],
  }));

  const ids = new Set(nodes.map((n) => n.id));
  for (const n of nodes) n.dependencies = n.dependencies.filter((d) => ids.has(d));

  const connections = (Array.isArray(raw?.connections) ? raw.connections : [])
    .map((c) => ({
      from: slug(String(c?.from ?? "")),
      to: slug(String(c?.to ?? "")),
      label: c?.label ? String(c.label) : undefined,
    }))
    .filter((c) => ids.has(c.from) && ids.has(c.to) && c.from !== c.to);

  return {
    projectName: (raw?.projectName || deriveName(idea)).toString(),
    summary: (raw?.summary || "").toString(),
    nodes,
    connections,
  };
}

function deriveName(idea: string): string {
  const words = idea.trim().replace(/\s+/g, " ").split(" ").slice(0, 4).join(" ");
  if (!words) return "Untitled System";
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function slug(s: string): string {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
