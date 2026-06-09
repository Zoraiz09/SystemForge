"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useWorkspace } from "@/lib/store";
import type { ArchitectureScore, ScoreDimension } from "@/lib/types";

export function ScoreDrawer() {
  const project = useWorkspace((s) => s.project);
  const open = useWorkspace((s) => s.scoreOpen);
  const pending = useWorkspace((s) => s.scorePending);
  const error = useWorkspace((s) => s.scoreError);
  const close = useWorkspace((s) => s.closeScore);
  const runScore = useWorkspace((s) => s.runScore);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  const score = project?.score;

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={close}
            className="absolute inset-0 z-20 bg-black/50"
          />
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "tween", duration: 0.28, ease: "easeOut" }}
            className="absolute top-0 right-0 z-30 flex h-full w-[460px] max-w-[94vw] flex-col border-l border-edge bg-panel"
          >
            <div className="flex items-center justify-between border-b border-edge px-5 py-4">
              <div>
                <div className="mono text-[11px] tracking-widest text-accent uppercase">
                  Architecture Score
                </div>
                <div className="mono mt-0.5 text-[11px] text-muted">
                  Graded by a principal architect
                </div>
              </div>
              <button
                onClick={close}
                aria-label="Close score"
                className="mono flex h-8 w-8 shrink-0 items-center justify-center border border-edge text-muted transition-colors hover:border-edge-strong hover:text-fg"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-5">
              {pending ? (
                <Loading />
              ) : error ? (
                <ErrorState message={error} onRetry={() => runScore(true)} />
              ) : score ? (
                <Content score={score} onRerun={() => runScore(true)} />
              ) : null}
            </div>

            <div className="border-t border-edge px-5 py-3">
              <button
                onClick={close}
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

function Content({
  score,
  onRerun,
}: {
  score: ArchitectureScore;
  onRerun: () => void;
}) {
  return (
    <motion.div
      initial="hidden"
      animate="show"
      variants={{ show: { transition: { staggerChildren: 0.08 } } }}
      className="space-y-6"
    >
      {/* Overall gauge */}
      <motion.div
        variants={fadeUp}
        className="flex items-center gap-5"
      >
        <Gauge value={score.overall} grade={score.grade} />
        <p className="text-[13px] leading-relaxed text-fg">{score.summary}</p>
      </motion.div>

      {/* Dimensions */}
      <div className="space-y-4">
        {score.dimensions.map((d, i) => (
          <DimensionBar key={d.name} d={d} index={i} />
        ))}
      </div>

      {/* Recommendations */}
      {score.recommendations.length > 0 && (
        <motion.div variants={fadeUp}>
          <div className="mono mb-2 text-[11px] tracking-widest text-accent uppercase">
            Raise the Score
          </div>
          <ul className="space-y-1.5">
            {score.recommendations.map((r, i) => (
              <li
                key={i}
                className="flex gap-2 text-[13px] leading-relaxed text-fg"
              >
                <span className="text-accent">→</span>
                <span>{r}</span>
              </li>
            ))}
          </ul>
        </motion.div>
      )}

      <motion.button
        variants={fadeUp}
        onClick={onRerun}
        whileTap={{ scale: 0.98 }}
        className="mono w-full border border-edge px-3 py-2 text-[11px] text-muted transition-colors hover:border-accent hover:text-fg"
      >
        ↻ Re-grade
      </motion.button>
    </motion.div>
  );
}

const fadeUp = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] } },
} as const;

function Gauge({ value, grade }: { value: number; grade: string }) {
  const r = 38;
  const c = 2 * Math.PI * r;
  const dash = (value / 100) * c;
  return (
    <div className="relative h-[100px] w-[100px] shrink-0">
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke="var(--edge-strong)"
          strokeWidth="7"
        />
        <motion.circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c - dash }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.span
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="text-2xl font-semibold text-fg"
        >
          {value}
        </motion.span>
        <span className="mono text-[10px] tracking-widest text-accent uppercase">
          Grade {grade}
        </span>
      </div>
    </div>
  );
}

function DimensionBar({ d, index }: { d: ScoreDimension; index: number }) {
  return (
    <motion.div variants={fadeUp}>
      <div className="mb-1 flex items-baseline justify-between">
        <span className="text-[13px] font-medium text-fg">{d.name}</span>
        <span className="mono text-[12px] text-muted">{d.score}/100</span>
      </div>
      <div className="h-1.5 w-full bg-edge-strong">
        <motion.div
          className="h-full bg-accent"
          initial={{ width: 0 }}
          animate={{ width: `${d.score}%` }}
          transition={{
            duration: 0.7,
            ease: [0.22, 1, 0.36, 1],
            delay: 0.2 + index * 0.08,
          }}
        />
      </div>
      <p className="mt-1 text-[12px] leading-relaxed text-muted">{d.rationale}</p>
    </motion.div>
  );
}

function Loading() {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-20 text-center">
      <span className="inline-block h-6 w-6 animate-spin border-2 border-accent border-t-transparent" />
      <div className="mono text-xs text-muted">
        Grading the architecture
        <motion.span
          aria-hidden
          animate={{ opacity: [0.2, 1, 0.2] }}
          transition={{ repeat: Infinity, duration: 1.4 }}
        >
          …
        </motion.span>
      </div>
    </div>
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
