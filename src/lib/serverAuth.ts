import { NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Guards for the AI API routes:
// 1. Authentication: the browser sends the user's Supabase access token (a
//    JWT) as "Authorization: Bearer <token>"; Supabase Auth validates it.
//    Without this, anyone could call the API directly and spend the Groq quota.
// 2. Rate limiting: each user gets RATE_LIMIT requests per RATE_WINDOW_SECONDS,
//    counted in Postgres (supabase/rate-limit.sql) so the limit holds across
//    every serverless instance.

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const RATE_LIMIT = 40;
export const RATE_WINDOW_SECONDS = 600;

let client: SupabaseClient | null = null;

function supabase(): SupabaseClient | null {
  if (!url || !anonKey) return null;
  if (!client) {
    client = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return client;
}

/**
 * Returns an error response (401 / 429) when the request must be rejected,
 * or null when it may proceed. If Supabase isn't configured (local
 * development without keys) the checks are skipped so the app still runs.
 */
export async function guardApi(
  req: Request,
  endpoint: string,
): Promise<NextResponse | null> {
  const sb = supabase();
  if (!sb) return null;

  const header = req.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  const { data, error } = token
    ? await sb.auth.getUser(token)
    : { data: { user: null }, error: null };
  if (error || !data.user) {
    return NextResponse.json(
      { error: "Please sign in to use SystemForge." },
      { status: 401 },
    );
  }

  // Run the limiter as the user (auth.uid() inside the SQL function).
  const asUser = createClient(url!, anonKey!, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data: allowed, error: rlError } = await asUser.rpc(
    "consume_rate_limit",
    {
      p_endpoint: endpoint,
      p_limit: RATE_LIMIT,
      p_window_seconds: RATE_WINDOW_SECONDS,
    },
  );
  if (rlError) {
    // Fail open (e.g. rate-limit.sql not run yet) rather than break the app.
    console.error("rate limit check failed:", rlError.message);
    return null;
  }
  if (allowed === false) {
    return NextResponse.json(
      {
        error: `Rate limit reached: ${RATE_LIMIT} AI requests per ${RATE_WINDOW_SECONDS / 60} minutes. Please wait a few minutes and try again.`,
        rateLimited: true,
      },
      { status: 429, headers: { "Retry-After": String(RATE_WINDOW_SECONDS) } },
    );
  }
  return null;
}
