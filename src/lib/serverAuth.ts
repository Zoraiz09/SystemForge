import { NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Server-side login enforcement for the AI API routes. The browser sends the
// user's Supabase access token (a JWT) as "Authorization: Bearer <token>";
// we ask Supabase Auth to validate it. Without this, anyone could call the
// API directly and spend the Groq quota.

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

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
 * Returns a 401 response when the request has no valid session, or null when
 * the caller is signed in. If Supabase isn't configured (local development
 * without keys) auth is skipped so the app still runs.
 */
export async function requireUser(req: Request): Promise<NextResponse | null> {
  const sb = supabase();
  if (!sb) return null;
  const header = req.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (token) {
    const { data, error } = await sb.auth.getUser(token);
    if (!error && data.user) return null;
  }
  return NextResponse.json(
    { error: "Please sign in to use SystemForge." },
    { status: 401 },
  );
}
