"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useWorkspace } from "@/lib/store";
import type { Competitor, MarketAnalysis } from "@/lib/types";

export function MarketDrawer() {
  const project = useWorkspace((s) => s.project);
  const open = useWorkspace((s) => s.marketOpen);
  const pending = useWorkspace((s) => s.marketPending);
  const error = useWorkspace((s) => s.marketError);
  const close = useWorkspace((s) => s.closeMarket);
  const runMarket = useWorkspace((s) => s.runMarket);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  const analysis = project?.marketAnalysis;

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
            className="absolute top-0 right-0 z-30 flex h-full w-[500px] max-w-[94vw] flex-col border-l border-edge bg-panel"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-edge px-5 py-4">
              <div className="min-w-0">
                <div className="mono text-[11px] tracking-widest text-accent uppercase">
                  Market &amp; Competition
                </div>
                <div className="mono mt-0.5 truncate text-[11px] text-muted">
                  Who you&apos;ll compete with in Pakistan
                </div>
              </div>
              <button
                onClick={close}
                aria-label="Close market analysis"
                className="mono flex h-8 w-8 shrink-0 items-center justify-center border border-edge text-muted transition-colors hover:border-edge-strong hover:text-fg"
              >
                ✕
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-5 py-5">
              {pending ? (
                <Loading />
              ) : error ? (
                <ErrorState message={error} onRetry={() => runMarket(true)} />
              ) : analysis ? (
                <Content analysis={analysis} onRerun={() => runMarket(true)} />
              ) : null}
            </div>

            {/* Footer */}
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
  analysis,
  onRerun,
}: {
  analysis: MarketAnalysis;
  onRerun: () => void;
}) {
  return (
    <motion.div
      initial="hidden"
      animate="show"
      variants={{ show: { transition: { staggerChildren: 0.08 } } }}
      className="space-y-5"
    >
      {/* Overview + threat gauge */}
      <motion.div variants={fadeUp}>
        <p className="text-sm leading-relaxed text-fg">{analysis.overview}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="mono border border-edge px-2 py-1 text-[11px] text-muted">
            {analysis.marketSize}
          </span>
          <ThreatBadge level={analysis.threatLevel} />
        </div>
        <p className="mt-2 text-[12px] leading-relaxed text-muted">
          {analysis.threatRationale}
        </p>
      </motion.div>

      {/* Competitors */}
      <motion.div variants={fadeUp}>
        <div className="mono mb-2 text-[11px] tracking-widest text-accent uppercase">
          Competitive Landscape
        </div>
        <div className="space-y-3">
          {analysis.competitors.map((c, i) => (
            <CompetitorCard key={i} c={c} index={i} />
          ))}
        </div>
      </motion.div>

      {/* Gap */}
      <motion.div
        variants={fadeUp}
        className="border border-accent/50 bg-accent-dim p-4"
      >
        <div className="mono mb-1 text-[11px] tracking-widest text-accent uppercase">
          The Opening
        </div>
        <p className="text-[13px] leading-relaxed text-fg">{analysis.gap}</p>
      </motion.div>

      {/* Differentiation */}
      <motion.div variants={fadeUp}>
        <div className="mono mb-2 text-[11px] tracking-widest text-muted uppercase">
          How You Stand Out
        </div>
        <ul className="space-y-1.5">
          {analysis.differentiation.map((d, i) => (
            <li
              key={i}
              className="flex gap-2 text-[13px] leading-relaxed text-fg"
            >
              <span className="text-accent">→</span>
              <span>{d}</span>
            </li>
          ))}
        </ul>
      </motion.div>

      <motion.button
        variants={fadeUp}
        onClick={onRerun}
        whileTap={{ scale: 0.98 }}
        className="mono w-full border border-edge px-3 py-2 text-[11px] text-muted transition-colors hover:border-accent hover:text-fg"
      >
        ↻ Re-run analysis
      </motion.button>
    </motion.div>
  );
}

const fadeUp = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] } },
} as const;

function CompetitorCard({ c, index }: { c: Competitor; index: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
      className="border border-edge bg-bg p-3.5 transition-colors duration-200 hover:border-edge-strong"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold text-fg">{c.name}</span>
        <span className="mono shrink-0 border border-edge px-1.5 py-0.5 text-[10px] tracking-wide text-muted uppercase">
          {c.category}
        </span>
      </div>
      {c.description && (
        <p className="mt-1 text-[12px] leading-relaxed text-muted">
          {c.description}
        </p>
      )}
      <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <MiniList title="Strengths" items={c.strengths} marker="+" accent />
        <MiniList title="Weaknesses" items={c.weaknesses} marker="–" />
      </div>
    </motion.div>
  );
}

function MiniList({
  title,
  items,
  marker,
  accent,
}: {
  title: string;
  items: string[];
  marker: string;
  accent?: boolean;
}) {
  if (!items?.length) return null;
  return (
    <div>
      <div className="mono mb-1 text-[10px] tracking-widest text-muted uppercase">
        {title}
      </div>
      <ul className="space-y-1">
        {items.map((it, i) => (
          <li
            key={i}
            className="flex gap-1.5 text-[12px] leading-relaxed text-fg"
          >
            <span className={accent ? "text-accent" : "text-muted"}>
              {marker}
            </span>
            <span>{it}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ThreatBadge({ level }: { level: string }) {
  const filled = level === "High" ? 3 : level === "Moderate" ? 2 : 1;
  return (
    <span className="mono inline-flex items-center gap-1.5 border border-edge px-2 py-1 text-[11px] text-fg">
      <span className="text-muted">Threat</span>
      <span className="flex items-center gap-0.5">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="h-2 w-1.5"
            style={{
              background: i < filled ? "var(--accent)" : "var(--edge-strong)",
            }}
          />
        ))}
      </span>
      <span>{level}</span>
    </span>
  );
}

function Loading() {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-20 text-center">
      <span className="inline-block h-6 w-6 animate-spin border-2 border-accent border-t-transparent" />
      <div className="mono text-xs text-muted">
        Scanning the competitive landscape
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
