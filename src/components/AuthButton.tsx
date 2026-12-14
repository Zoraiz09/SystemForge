"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { signOut, useAuth } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase";

/** Header widget: "Sign in", or the user's projects link + sign out. */
export function AuthButton() {
  const { user, ready } = useAuth();
  const router = useRouter();

  if (!isSupabaseConfigured() || !ready) return null;

  if (!user) {
    return (
      <Link
        href="/login"
        className="mono flex h-7 items-center border border-edge px-3 text-[11px] text-muted transition-colors hover:border-accent hover:text-fg"
      >
        Sign in
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Link
        href="/projects"
        className="mono flex h-7 items-center gap-1.5 border border-edge px-3 text-[11px] text-muted transition-colors hover:border-accent hover:text-fg"
      >
        ☁ My Projects
      </Link>
      <button
        onClick={async () => {
          await signOut();
          router.push("/");
        }}
        title={user.email ?? undefined}
        className="mono flex h-7 items-center border border-edge px-3 text-[11px] text-muted transition-colors hover:border-edge-strong hover:text-fg"
      >
        Sign out
      </button>
    </div>
  );
}
