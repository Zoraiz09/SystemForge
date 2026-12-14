"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase";

/**
 * Login gate for app pages: signed-out visitors are sent to /login and
 * returned to the page they wanted afterwards. (The API routes enforce the
 * same rule server-side, so this is UX, not the security boundary.)
 */
export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, ready } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const enabled = isSupabaseConfigured();

  useEffect(() => {
    if (enabled && ready && !user) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [enabled, ready, user, router, pathname]);

  if (enabled && (!ready || !user)) {
    return (
      <div className="flex h-screen items-center justify-center">
        <span className="inline-block h-6 w-6 animate-spin border-2 border-accent border-t-transparent" />
      </div>
    );
  }
  return <>{children}</>;
}
