"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { analysisKey, useWorkspace } from "@/lib/store";
import { AGENT_LABELS } from "@/lib/prompts";
import { AgentResultView } from "./AgentResultView";

export function AnalysisDrawer() {
  const project = useWorkspace((s) => s.project);
  const active = useWorkspace((s) => s.active);
  const pending = useWorkspace((s) => s.pending);
  const errors = useWorkspace((s) => s.errors);
  const close = useWorkspace((s) => s.closeAnalysis);
  const runAgent = useWorkspace((s) => s.runAgent);
  const selectNode = useWorkspace((s) => s.selectNode);

  const open = Boolean(active && project);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  const key = active ? analysisKey(active.agent, active.scopeId) : null;
  const result = key && project ? project.analyses[key] : undefined;
  const isPending = key ? pending[key] : false;
  const error = key ? errors[key] : undefined;

  const scopeLabel = active?.scopeId
    ? project?.architecture.nodes.find((n) => n.id === active.scopeId)?.label
    : project?.architecture.projectName;

  return (
    <AnimatePresence>
      {open && active && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={close}
            className="absolute inset-0 z-20 bg-black/50"
          />
          {/* Drawer */}
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "tween", duration: 0.28, ease: "easeOut" }}
            className="absolute top-0 right-0 z-30 flex h-full w-[480px] max-w-[92vw] flex-col border-l border-edge bg-panel"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-edge px-5 py-4">
              <div className="min-w-0">
                <div className="mono text-[11px] tracking-widest text-accent uppercase">
                  {AGENT_LABELS[active.agent]}
                </div>
                <div className="mono mt-0.5 truncate text-[11px] text-muted">
                  {active.scopeId ? "Component" : "System"} · {scopeLabel}
                </div>
              </div>
              <button
                onClick={close}
                aria-label="Close analysis"
                className="mono flex h-8 w-8 shrink-0 items-center justify-center border border-edge text-muted transition-colors hover:border-edge-strong hover:text-fg"
              >
                ✕
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-5 py-5">
              {isPending ? (
                <LoadingState agentLabel={AGENT_LABELS[active.agent]} />
              ) : error ? (
                <ErrorState
                  message={error}
                  onRetry={() => runAgent(active.agent)}
                />
              ) : result ? (
                <AgentResultView result={result} />
              ) : null}
            </div>

            {/* Footer: jump back to canvas */}
            <div className="border-t border-edge px-5 py-3">
              <button
                onClick={() => {
                  selectNode(null);
                  close();
                }}
                className="mono text-[11px] text-muted transition-colors hover:text-fg"
              >
                ← Back to canvas
              </button>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

function LoadingState({ agentLabel }: { agentLabel: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-20 text-center">
      <span className="inline-block h-6 w-6 animate-spin border-2 border-accent border-t-transparent" />
      <div className="mono text-xs text-muted">
        Running {agentLabel}
        <AnimatedDots />
      </div>
    </div>
  );
}

function AnimatedDots() {
  return (
    <motion.span
      aria-hidden
      animate={{ opacity: [0.2, 1, 0.2] }}
      transition={{ repeat: Infinity, duration: 1.4 }}
    >
      …
    </motion.span>
  );
}

function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-16 text-center">
      <div className="mono text-xs text-red-400">{message}</div>
      <button
        onClick={onRetry}
        className="mono border border-edge px-4 py-2 text-xs text-fg transition-colors hover:border-accent"
      >
        Retry
      </button>
    </div>
  );
}
