import { NextResponse } from "next/server";
import { guardApi } from "@/lib/serverAuth";
import { MARKET_SYSTEM, marketUser } from "@/lib/market";
import { groqJSON, hasGroq, describeAiError } from "@/lib/groq";
import type { Competitor, MarketAnalysis } from "@/lib/types";

export async function POST(req: Request) {
  const unauthorized = await guardApi(req, "market");
  if (unauthorized) return unauthorized;

  let idea = "";
  let summary = "";
  try {
    const body = await req.json();
    idea = (body?.idea ?? "").toString().trim();
    summary = (body?.summary ?? "").toString();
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
    const raw = await groqJSON<MarketAnalysis>(
      MARKET_SYSTEM,
      marketUser(idea, summary),
      { temperature: 0.5, maxTokens: 3072 },
    );
    return NextResponse.json({ analysis: normalize(raw), source: "groq" });
  } catch (err) {
    console.error("market analysis failed:", err);
    const info = describeAiError(err);
    return NextResponse.json(
      { error: info.message, rateLimited: info.rateLimited },
      { status: info.status },
    );
  }
}

function normalize(raw: MarketAnalysis): MarketAnalysis {
  const competitors: Competitor[] = Array.isArray(raw?.competitors)
    ? raw.competitors.slice(0, 6).map((c) => ({
        name: (c?.name || "Competitor").toString(),
        category: (c?.category || "Other").toString().slice(0, 16),
        description: (c?.description || "").toString(),
        strengths: arr(c?.strengths),
        weaknesses: arr(c?.weaknesses),
      }))
    : [];

  return {
    overview: (raw?.overview || "").toString(),
    marketSize: (raw?.marketSize || "").toString(),
    competitors,
    gap: (raw?.gap || "").toString(),
    differentiation: arr(raw?.differentiation),
    threatLevel: ["Low", "Moderate", "High"].includes(raw?.threatLevel as string)
      ? raw.threatLevel
      : "Moderate",
    threatRationale: (raw?.threatRationale || "").toString(),
  };
}

function arr(v: unknown): string[] {
  return Array.isArray(v) ? v.map(String).slice(0, 6) : [];
}
