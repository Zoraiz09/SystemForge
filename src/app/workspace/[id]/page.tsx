"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { useParams, useRouter } from "next/navigation";
import { useWorkspace } from "@/lib/store";
import { getProject } from "@/lib/persistence";
import { useAuth } from "@/lib/auth";
import { getCloudProject, saveCloudProject } from "@/lib/cloudProjects";
import { AuthButton } from "@/components/AuthButton";
import { ArchitectureCanvas } from "@/components/canvas/ArchitectureCanvas";
import { ContextPanel } from "@/components/panel/ContextPanel";
import { AnalysisDrawer } from "@/components/panel/AnalysisDrawer";
import { MarketDrawer } from "@/components/panel/MarketDrawer";
import { ScoreDrawer } from "@/components/panel/ScoreDrawer";
import { CloudDrawer } from "@/components/panel/CloudDrawer";
import { CouncilModal } from "@/components/council/CouncilModal";

export default function WorkspacePage() {
  const router = useRouter();
  const params = useParams();
  const id = typeof params.id === "string" ? params.id : "";

  const project = useWorkspace((s) => s.project);
  const loadProject = useWorkspace((s) => s.loadProject);
  const regenerate = useWorkspace((s) => s.regenerate);
  const regenerating = useWorkspace((s) => s.regenerating);
  const runCloud = useWorkspace((s) => s.runCloud);
  const cloudPending = useWorkspace((s) => s.cloudPending);
  const hasCloudPlan = Boolean(project?.cloudPlan);
  const [notFound, setNotFound] = useState(false);
  const { user, ready } = useAuth();

  // Re-hydrate: sessionStorage first (fast, works signed out), then the
  // user's cloud projects in Supabase (another device / a new session).
  useEffect(() => {
    if (project?.id === id) return;
    const stored = getProject(id); // client-only sessionStorage read
    if (stored) {
      loadProject(stored);
      return;
    }
    if (!ready) return; // wait for the auth check before deciding
    if (!user) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setNotFound(true);
      return;
    }
    let cancelled = false;
    getCloudProject(id).then((p) => {
      if (cancelled) return;
      if (p) loadProject(p);
      else setNotFound(true);
    });
    return () => {
      cancelled = true;
    };
  }, [id, project, loadProject, ready, user]);

  const projectId = project?.id;

  // The cloud deployment plan is the headline feature: prepare it in the
  // background as soon as an architecture is open, so it's ready on click.
  const autoPlanned = useRef<string | null>(null);
  useEffect(() => {
    if (!projectId || hasCloudPlan || autoPlanned.current === projectId) return;
    autoPlanned.current = projectId;
    void runCloud(false, false);
  }, [projectId, hasCloudPlan, runCloud]);

  // A project made while signed out is saved to the cloud once you sign in.
  useEffect(() => {
    const p = useWorkspace.getState().project;
    if (user && p && p.id === projectId) void saveCloudProject(p);
  }, [user, projectId]);

  if (notFound) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-4">
        <div className="mono text-sm text-muted">Project not found.</div>
        <button
          onClick={() => router.replace("/create")}
          className="mono border border-edge px-4 py-2 text-xs text-fg transition-colors hover:border-accent"
        >
          ← Start a new architecture
        </button>
      </div>
    );
  }

  if (!project || project.id !== id) {
    return (
      <div className="flex h-screen items-center justify-center">
        <span className="inline-block h-6 w-6 animate-spin border-2 border-accent border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col">
      {/* Header bar */}
      <header className="flex h-12 shrink-0 items-center justify-between border-b border-edge bg-panel px-4">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href="/create"
            aria-label="Back to create"
            className="group mono flex h-7 items-center gap-1.5 border border-edge px-2.5 text-[11px] text-muted transition-colors hover:border-edge-strong hover:text-fg"
          >
            <span className="transition-transform duration-200 group-hover:-translate-x-0.5">
              ←
            </span>
            New
          </Link>
          <Link
            href="/"
            className="mono flex items-center gap-2 text-[11px] tracking-[0.2em] text-muted uppercase transition-colors hover:text-fg"
          >
            <span className="inline-block h-2 w-2 bg-accent" />
            SystemForge
          </Link>
          <span className="text-edge-strong">/</span>
          <span className="truncate text-sm text-fg">
            {project.architecture.projectName}
          </span>
        </div>
        <div className="flex items-center gap-3">
          {ready && user && (
            <span className="mono hidden text-[11px] text-accent md:inline" title="Synced to Supabase">
              ☁ Saved
            </span>
          )}
          <span className="mono hidden text-[11px] text-muted lg:inline">
            {project.architecture.nodes.length} nodes ·{" "}
            {project.architecture.connections.length} connections
          </span>
          <motion.button
            onClick={() => runCloud()}
            whileTap={{ scale: 0.97 }}
            className="mono flex h-7 items-center gap-2 bg-accent px-3 text-[11px] font-medium text-bg transition-opacity hover:opacity-90"
          >
            {cloudPending && !hasCloudPlan ? (
              <span className="inline-block h-3 w-3 animate-spin border border-bg border-t-transparent" />
            ) : (
              <span>☁</span>
            )}
            Cloud Deployment Plan
          </motion.button>
          <Link
            href={`/workspace/${project.id}/report`}
            className="mono flex h-7 items-center gap-2 border border-edge px-3 text-[11px] text-muted transition-colors hover:border-accent hover:text-fg"
          >
            ⤓ Report
          </Link>
          <button
            onClick={regenerate}
            disabled={regenerating}
            className="mono flex h-7 items-center gap-2 border border-edge px-3 text-[11px] text-muted transition-colors hover:border-accent hover:text-fg disabled:opacity-50"
          >
            {regenerating ? (
              <>
                <span className="inline-block h-3 w-3 animate-spin border border-accent border-t-transparent" />
                Regenerating…
              </>
            ) : (
              <>↻ Regenerate</>
            )}
          </button>
          <AuthButton />
        </div>
      </header>

      {/* Body: canvas + context panel + drawer overlay */}
      <div className="relative flex min-h-0 flex-1">
        <div className="min-w-0 flex-1">
          <ArchitectureCanvas architecture={project.architecture} />
        </div>
        <div className="w-[340px] shrink-0">
          <ContextPanel />
        </div>
        <AnalysisDrawer />
        <MarketDrawer />
        <ScoreDrawer />
        <CloudDrawer />
      </div>

      <CouncilModal />
    </div>
  );
}
