"use client";

import { useEffect } from "react";
import { create } from "zustand";
import type { User } from "@supabase/supabase-js";
import { getSupabase } from "./supabase";

interface AuthState {
  user: User | null;
  /** True once the initial session check has finished. */
  ready: boolean;
}

export const useAuthStore = create<AuthState>(() => ({ user: null, ready: false }));

let started = false;

function start() {
  if (started) return;
  started = true;
  const sb = getSupabase();
  if (!sb) {
    useAuthStore.setState({ user: null, ready: true });
    return;
  }
  sb.auth.getSession().then(({ data }) => {
    useAuthStore.setState({ user: data.session?.user ?? null, ready: true });
  });
  sb.auth.onAuthStateChange((_event, session) => {
    useAuthStore.setState({ user: session?.user ?? null, ready: true });
  });
}

/** Current Supabase user (null when signed out or Supabase isn't configured). */
export function useAuth() {
  useEffect(start, []);
  return useAuthStore();
}

export function currentUser(): User | null {
  return useAuthStore.getState().user;
}

export async function signOut() {
  await getSupabase()?.auth.signOut();
}
