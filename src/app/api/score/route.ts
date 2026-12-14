import { NextResponse } from "next/server";
import { guardApi } from "@/lib/serverAuth";
import { SCORE_SYSTEM, scoreUser, normalizeScore } from "@/lib/score";
import { groqJSON, hasGroq, describeAiError } from "@/lib/groq";
import type { Architecture, ArchitectureScore } from "@/lib/types";

interface ScoreRequest {
  idea: string;
  architecture: Architecture;
}

export async function POST(req: Request) {
  const unauthorized = await guardApi(req, "score");
  if (unauthorized) return unauthorized;

  let body: ScoreRequest;
  try {
    body = (await req.json()) as ScoreRequest;
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  if (!body?.architecture?.nodes?.length) {
    return NextResponse.json({ error: "Missing architecture" }, { status: 400 });
  }

  if (!hasGroq()) {
    const info = describeAiError(undefined);
    return NextResponse.json(
      { error: info.message, rateLimited: info.rateLimited },
      { status: info.status },
    );
  }

  try {
    const raw = await groqJSON<Partial<ArchitectureScore>>(
      SCORE_SYSTEM,
      scoreUser(body.idea ?? "", body.architecture),
      { temperature: 0.4, maxTokens: 1536 },
    );
    return NextResponse.json({ score: normalizeScore(raw), source: "groq" });
  } catch (err) {
    console.error("score failed:", err);
    const info = describeAiError(err);
    return NextResponse.json(
      { error: info.message, rateLimited: info.rateLimited },
      { status: info.status },
    );
  }
}
