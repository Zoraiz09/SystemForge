"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { BackButton } from "@/components/BackButton";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";

type Mode = "signin" | "signup";

export default function LoginPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // After sign-in, return to the page that sent us here (same-origin paths only).
  useEffect(() => {
    if (!user) return;
    const next = new URLSearchParams(window.location.search).get("next");
    router.replace(next && next.startsWith("/") && !next.startsWith("//") ? next : "/create");
  }, [user, router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const sb = getSupabase();
    if (!sb || busy) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      if (mode === "signin") {
        const { error } = await sb.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else {
        const { data, error } = await sb.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/create` },
        });
        if (error) throw error;
        if (!data.session) {
          setNotice("Account created. Check your email for a confirmation link, then sign in.");
          setMode("signin");
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center px-6">
      <div className="absolute top-5 left-5">
        <BackButton href="/" label="Home" />
      </div>
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="w-full max-w-sm"
      >
        <div className="mono mb-3 flex items-center gap-2 text-xs tracking-[0.25em] text-muted uppercase">
          <span className="inline-block h-2 w-2 bg-accent" />
          SystemForge
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-fg">
          {mode === "signin" ? "Sign in" : "Create an account"}
        </h1>
        <p className="mono mt-2 text-[12px] text-muted">
          An account is required to use SystemForge. Your architectures and cloud
          plans are saved to your account and open from any device.
        </p>

        {!isSupabaseConfigured() ? (
          <p className="mono mt-6 text-xs text-red-400">
            Accounts are not configured on this deployment (Supabase env vars missing).
          </p>
        ) : (
          <form onSubmit={submit} className="mt-6 space-y-3">
            <input
              type="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mono w-full border border-edge bg-panel px-3 py-2.5 text-sm text-fg placeholder:text-muted/60 focus:border-accent focus:outline-none"
            />
            <input
              type="password"
              required
              minLength={6}
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
              placeholder="Password (min 6 characters)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mono w-full border border-edge bg-panel px-3 py-2.5 text-sm text-fg placeholder:text-muted/60 focus:border-accent focus:outline-none"
            />
            <button
              type="submit"
              disabled={busy}
              className="w-full bg-accent px-4 py-2.5 text-sm font-medium text-bg transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"}
            </button>
            {error && <p className="mono text-xs text-red-400">{error}</p>}
            {notice && <p className="mono text-xs text-accent">{notice}</p>}
            <button
              type="button"
              onClick={() => {
                setMode(mode === "signin" ? "signup" : "signin");
                setError(null);
              }}
              className="mono w-full pt-2 text-[11px] text-muted transition-colors hover:text-fg"
            >
              {mode === "signin"
                ? "No account? Create one →"
                : "Already have an account? Sign in →"}
            </button>
          </form>
        )}
      </motion.div>
    </main>
  );
}
