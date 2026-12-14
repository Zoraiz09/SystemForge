import { NextResponse } from "next/server";
import { hasGroq } from "@/lib/groq";

// Liveness/readiness probe for load balancers, container orchestrators and
// uptime monitors. Never calls the AI provider, so it is cheap to hit often.
export const dynamic = "force-dynamic";

const startedAt = Date.now();

export function GET() {
  return NextResponse.json({
    status: "ok",
    service: "systemforge",
    uptimeSeconds: Math.round((Date.now() - startedAt) / 1000),
    aiConfigured: hasGroq(),
    databaseConfigured: Boolean(
      process.env.NEXT_PUBLIC_SUPABASE_URL &&
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    ),
    region: process.env.VERCEL_REGION ?? process.env.AWS_REGION ?? "local",
    runtime: process.env.VERCEL ? "vercel" : "node",
    timestamp: new Date().toISOString(),
  });
}
