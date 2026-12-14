"use client";

import { getSupabase } from "./supabase";

/** POST JSON to one of our API routes with the user's session token attached. */
export async function apiPost(path: string, body: unknown): Promise<Response> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  const sb = getSupabase();
  if (sb) {
    const { data } = await sb.auth.getSession();
    const token = data.session?.access_token;
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  return fetch(path, { method: "POST", headers, body: JSON.stringify(body) });
}
