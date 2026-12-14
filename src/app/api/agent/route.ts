import { NextResponse } from "next/server";
import { guardApi } from "@/lib/serverAuth";
import { agentSystem, agentUser } from "@/lib/prompts";
import { groqJSON, hasGroq, describeAiError } from "@/lib/groq";
import type { AgentResult, AgentType } from "@/lib/types";

const AGENTS: AgentType[] = [
  "cost",
  "risk",
  "scaling",
  "roadmap",
  "apis",
  "database",
  "startup",
];

interface AgentRequest {
  agent: AgentType;
  idea: string;
  architectureSummary: string;
  nodeLabel?: string;
  nodePurpose?: string;
  nodeStack?: string[];
}

export async function POST(req: Request) {
  const unauthorized = await guardApi(req, "agent");
  if (unauthorized) return unauthorized;

  let body: AgentRequest;
  try {
    body = (await req.json()) as AgentRequest;
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  if (!AGENTS.includes(body.agent)) {
    return NextResponse.json({ error: "Unknown agent" }, { status: 400 });
  }

  if (!hasGroq()) {
    const info = describeAiError(undefined);
    return NextResponse.json(
      { error: info.message, rateLimited: info.rateLimited },
      { status: info.status },
    );
  }

  try {
    const raw = await groqJSON<Omit<AgentResult, "agent">>(
      agentSystem(body.agent),
      agentUser(body),
      { temperature: 0.5, maxTokens: 4096 },
    );
    return NextResponse.json({
      result: normalize(raw, body.agent),
      source: "groq",
    });
  } catch (err) {
    console.error("agent failed:", err);
    const info = describeAiError(err);
    return NextResponse.json(
      { error: info.message, rateLimited: info.rateLimited },
      { status: info.status },
    );
  }
}

function normalize(raw: Omit<AgentResult, "agent">, agent: AgentType): AgentResult {
  const sections = Array.isArray(raw?.sections) ? raw.sections : [];
  return {
    agent,
    summary: (raw?.summary || "").toString(),
    sections: sections.map((s) => ({
      heading: (s?.heading || "").toString(),
      body: s?.body ? String(s.body) : undefined,
      items: Array.isArray(s?.items)
        ? s.items.map((it) => ({
            label: (it?.label || "").toString(),
            value: it?.value ? String(it.value) : undefined,
            detail: it?.detail ? String(it.detail) : undefined,
          }))
        : undefined,
    })),
  };
}
