"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { BackButton } from "@/components/BackButton";
import { AuthButton } from "@/components/AuthButton";
import { useAuth } from "@/lib/auth";
import {
  deleteCloudProject,
  getCloudProject,
  listCloudProjects,
  type ProjectSummary,
} from "@/lib/cloudProjects";
import { useWorkspace } from "@/lib/store";

export default function ProjectsPage() {
  const router = useRouter();
  const { user, ready } = useAuth();
  const loadProject = useWorkspace((s) => s.loadProject);
  const [projects, setProjects] = useState<ProjectSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setError(null);
      setProjects(await listCloudProjects());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load projects");
      setProjects([]);
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh();
  }, [ready, user, router, refresh]);

  async function open(id: string) {
    setBusyId(id);
    const p = await getCloudProject(id);
    if (p) {
      loadProject(p);
      router.push(`/workspace/${id}`);
    } else {
      setError("Could not open that project.");
      setBusyId(null);
    }
  }

  async function remove(id: string) {
    setBusyId(id);
    try {
      await deleteCloudProject(id);
      setProjects((ps) => ps?.filter((p) => p.id !== id) ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Delete failed");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <main className="min-h-screen">
      <header className="flex items-center justify-between border-b border-edge px-6 py-3">
        <BackButton href="/" label="Home" />
        <div className="flex items-center gap-2">
          <Link
            href="/create"
            className="mono flex h-7 items-center bg-accent px-3 text-[11px] font-medium text-bg transition-opacity hover:opacity-90"
          >
            + New architecture
          </Link>
          <AuthButton />
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-6 py-10">
        <div className="mono text-[11px] tracking-widest text-accent uppercase">
          Cloud Workspace
        </div>
        <h1 className="mt-1 text-2xl font-semibold text-fg">My Projects</h1>
        <p className="mono mt-1 text-[12px] text-muted">
          {user?.email} · stored in Supabase Postgres, private to your account
        </p>

        {error && <p className="mono mt-6 text-xs text-red-400">{error}</p>}

        {projects === null ? (
          <div className="mt-16 flex justify-center">
            <span className="inline-block h-6 w-6 animate-spin border-2 border-accent border-t-transparent" />
          </div>
        ) : projects.length === 0 && !error ? (
          <div className="mt-10 border border-edge bg-panel p-8 text-center">
            <p className="text-sm text-muted">No saved projects yet.</p>
            <Link
              href="/create"
              className="mono mt-4 inline-block border border-edge px-4 py-2 text-xs text-fg transition-colors hover:border-accent"
            >
              Design your first system →
            </Link>
          </div>
        ) : (
          <motion.ul
            initial="hidden"
            animate="show"
            variants={{ show: { transition: { staggerChildren: 0.05 } } }}
            className="mt-6 space-y-2"
          >
            {projects.map((p) => (
              <motion.li
                key={p.id}
                variants={{ hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0 } }}
                className="flex items-center gap-4 border border-edge bg-panel px-4 py-3 transition-colors hover:border-edge-strong"
              >
                <button onClick={() => open(p.id)} className="min-w-0 flex-1 text-left" disabled={busyId === p.id}>
                  <div className="truncate text-sm font-semibold text-fg">{p.name}</div>
                  <div className="mono truncate text-[11px] text-muted">{p.idea}</div>
                </button>
                <span className="mono hidden shrink-0 text-[11px] text-muted sm:inline">
                  {new Date(p.updatedAt).toLocaleString()}
                </span>
                <button
                  onClick={() => remove(p.id)}
                  disabled={busyId === p.id}
                  aria-label={`Delete ${p.name}`}
                  className="mono shrink-0 border border-edge px-2 py-1 text-[11px] text-muted transition-colors hover:border-red-400 hover:text-red-400 disabled:opacity-40"
                >
                  Delete
                </button>
              </motion.li>
            ))}
          </motion.ul>
        )}
      </div>
    </main>
  );
}
