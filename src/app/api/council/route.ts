import { NextResponse } from "next/server";
import { guardApi } from "@/lib/serverAuth";
import {
  COUNCIL,
  memberSystem,
  memberUser,
  verdictSystem,
  verdictUser,
} from "@/lib/council";
import { groqJSON, hasGroq, describeAiError } from "@/lib/groq";
import type { CouncilArgument, CouncilVerdict } from "@/lib/types";

function aiError(err: unknown) {
  const info = describeAiError(err);
  return NextResponse.json(
    { error: info.message, rateLimited: info.rateLimited },
    { status: info.status },
  );
}

interface CouncilRequest {
  kind: "member" | "verdict";
  role?: string;
  question: string;
  idea: string;
  summary: string;
  transcript: CouncilArgument[];
}

export async function POST(req: Request) {
  const unauthorized = await guardApi(req, "council");
  if (unauthorized) return unauthorized;

  let body: CouncilRequest;
  try {
    body = (await req.json()) as CouncilRequest;
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const transcript = Array.isArray(body.transcript) ? body.transcript : [];

  // ---- Verdict turn ----
  if (body.kind === "verdict") {
    if (!hasGroq()) return aiError(undefined);
    try {
      const raw = await groqJSON<CouncilVerdict>(
        verdictSystem(),
        verdictUser({
          question: body.question,
          idea: body.idea,
          summary: body.summary,
          transcript,
        }),
        { temperature: 0.5, maxTokens: 1536 },
      );
      return NextResponse.json({ verdict: normalizeVerdict(raw) });
    } catch (err) {
      console.error("council verdict failed:", err);
      return aiError(err);
    }
  }

  // ---- Member turn ----
  const member = COUNCIL.find((m) => m.role === body.role);
  if (!member) {
    return NextResponse.json({ error: "Unknown council member" }, { status: 400 });
  }

  if (!hasGroq()) return aiError(undefined);

  try {
    const raw = await groqJSON<Omit<CouncilArgument, "role">>(
      memberSystem(member.role, member.lens),
      memberUser({
        role: member.role,
        question: body.question,
        idea: body.idea,
        summary: body.summary,
        transcript,
      }),
      { temperature: 0.6, maxTokens: 700 },
    );
    return NextResponse.json({
      argument: {
        role: member.role,
        position: (raw?.position || "Position").toString().slice(0, 40),
        argument: (raw?.argument || "").toString(),
      },
    });
  } catch (err) {
    console.error("council member failed:", err);
    return aiError(err);
  }
}

function normalizeVerdict(raw: CouncilVerdict): CouncilVerdict {
  return {
    recommendation: (raw?.recommendation || "No clear recommendation.").toString(),
    rationale: (raw?.rationale || "").toString(),
    tradeoffs: Array.isArray(raw?.tradeoffs)
      ? raw.tradeoffs.map(String).slice(0, 5)
      : [],
    conditions: Array.isArray(raw?.conditions)
      ? raw.conditions.map(String).slice(0, 5)
      : [],
  };
}
