"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useWorkspace } from "@/lib/store";
import {
  CHIEF,
  COUNCIL,
  SUGGESTED_QUESTIONS,
} from "@/lib/council";
import type { CouncilArgument, CouncilVerdict } from "@/lib/types";

type Phase = "idle" | "debating" | "verdict" | "done" | "error";

export function CouncilModal() {
  const open = useWorkspace((s) => s.councilOpen);
  const close = useWorkspace((s) => s.closeCouncil);
  const project = useWorkspace((s) => s.project);

  const [question, setQuestion] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [messages, setMessages] = useState<CouncilArgument[]>([]);
  const [speaking, setSpeaking] = useState<string | null>(null);
  const [verdict, setVerdict] = useState<CouncilVerdict | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const reset = useCallback(() => {
    setPhase("idle");
    setMessages([]);
    setVerdict(null);
    setSpeaking(null);
    setQuestion("");
    setErrorMsg(null);
  }, []);

  const handleClose = useCallback(() => {
    close();
    // small delay so the exit animation isn't janky before clearing
    setTimeout(reset, 250);
  }, [close, reset]);

  // Close on Escape.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, handleClose]);

  async function turn(payload: Record<string, unknown>) {
    const res = await fetch("/api/council", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body?.error || `Request failed (${res.status})`);
    }
    return res.json();
  }

  async function convene(q: string) {
    if (!project) return;
    const ctx = {
      question: q,
      idea: project.idea,
      summary: project.architecture.summary,
    };
    setQuestion(q);
    setMessages([]);
    setVerdict(null);
    setErrorMsg(null);
    setPhase("debating");

    const transcript: CouncilArgument[] = [];
    try {
      for (const member of COUNCIL) {
        setSpeaking(member.role);
        const data = await turn({
          kind: "member",
          role: member.role,
          ...ctx,
          transcript,
        });
        const arg = data.argument as CouncilArgument;
        transcript.push(arg);
        setMessages([...transcript]);
      }
      setSpeaking(CHIEF.role);
      setPhase("verdict");
      const v = await turn({ kind: "verdict", ...ctx, transcript });
      setVerdict(v.verdict as CouncilVerdict);
      setPhase("done");
      setSpeaking(null);
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : "The council hit an error.");
      setPhase("error");
      setSpeaking(null);
    }
  }

  const memberOf = (role: string) =>
    COUNCIL.find((m) => m.role === role);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={handleClose}
          />
          <motion.div
            initial={{ scale: 0.97, y: 10, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.98, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="relative z-10 flex max-h-[86vh] w-full max-w-2xl flex-col border border-edge bg-panel"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-edge px-5 py-4">
              <div>
                <div className="mono text-[11px] tracking-widest text-accent uppercase">
                  Architecture Council
                </div>
                <div className="mono mt-0.5 text-[11px] text-muted">
                  {COUNCIL.length} specialists debate · Chief Architect rules
                </div>
              </div>
              <button
                onClick={handleClose}
                aria-label="Close council"
                className="mono flex h-8 w-8 items-center justify-center border border-edge text-muted transition-colors hover:border-edge-strong hover:text-fg"
              >
                ✕
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-5 py-5">
              {phase === "idle" ? (
                <IdleState
                  question={question}
                  setQuestion={setQuestion}
                  onConvene={convene}
                />
              ) : (
                <div className="space-y-4">
                  {/* Question banner */}
                  <div className="border border-edge bg-bg px-4 py-3">
                    <div className="mono text-[10px] tracking-widest text-muted uppercase">
                      On the table
                    </div>
                    <div className="mt-1 text-sm text-fg">{question}</div>
                  </div>

                  {/* Member arguments */}
                  {messages.map((m, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex gap-3"
                    >
                      <Avatar initials={memberOf(m.role)?.initials ?? "?"} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-fg">
                            {m.role}
                          </span>
                          <span className="mono border border-edge px-1.5 py-0.5 text-[10px] text-accent">
                            {m.position}
                          </span>
                        </div>
                        <p className="mt-1 text-[13px] leading-relaxed text-muted">
                          {m.argument}
                        </p>
                      </div>
                    </motion.div>
                  ))}

                  {/* Typing indicator */}
                  {speaking && phase !== "done" && (
                    <div className="flex items-center gap-3">
                      <Avatar
                        initials={
                          speaking === CHIEF.role
                            ? CHIEF.initials
                            : memberOf(speaking)?.initials ?? "?"
                        }
                        dim
                      />
                      <div className="mono text-[12px] text-muted">
                        {speaking} is{" "}
                        {speaking === CHIEF.role ? "deliberating" : "weighing in"}
                        <Dots />
                      </div>
                    </div>
                  )}

                  {/* Verdict */}
                  {verdict && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mt-2 border border-accent bg-accent-dim p-4"
                    >
                      <div className="flex items-center gap-2">
                        <Avatar initials={CHIEF.initials} accent />
                        <div className="mono text-[11px] tracking-widest text-accent uppercase">
                          Verdict · {CHIEF.role}
                        </div>
                      </div>
                      <p className="mt-3 text-sm font-semibold text-fg">
                        {verdict.recommendation}
                      </p>
                      <p className="mt-2 text-[13px] leading-relaxed text-muted">
                        {verdict.rationale}
                      </p>
                      <VerdictList title="Tradeoffs" items={verdict.tradeoffs} />
                      <VerdictList
                        title="Reconsider if"
                        items={verdict.conditions}
                      />
                    </motion.div>
                  )}

                  {phase === "error" && (
                    <div className="flex flex-col items-center gap-3 py-6 text-center">
                      <div className="mono text-xs leading-relaxed text-red-400">
                        {errorMsg ?? "The council hit an error."}
                      </div>
                      <button
                        onClick={() => convene(question)}
                        className="mono border border-edge px-4 py-2 text-xs text-fg transition-colors hover:border-accent"
                      >
                        Retry
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Footer */}
            {phase !== "idle" && (
              <div className="flex items-center justify-between border-t border-edge px-5 py-3">
                <button
                  onClick={reset}
                  className="mono text-[11px] text-muted transition-colors hover:text-fg"
                >
                  ← Ask another question
                </button>
                {phase === "done" && (
                  <span className="mono text-[11px] text-accent">
                    Debate complete
                  </span>
                )}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function IdleState({
  question,
  setQuestion,
  onConvene,
}: {
  question: string;
  setQuestion: (q: string) => void;
  onConvene: (q: string) => void;
}) {
  return (
    <div>
      <p className="text-sm leading-relaxed text-muted">
        Put a design decision to the council. Each specialist argues their
        corner — seeing the others&apos; points — then the Chief Architect
        delivers a verdict tailored to your system.
      </p>

      <div className="mt-5 border border-edge bg-bg p-2">
        <textarea
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && question.trim())
              onConvene(question.trim());
          }}
          rows={2}
          autoFocus
          placeholder="e.g. Monolith or microservices for this system?"
          className="w-full resize-none bg-transparent px-2 py-2 text-sm text-fg placeholder:text-muted/60 focus:outline-none"
        />
        <div className="flex justify-end px-1">
          <button
            onClick={() => question.trim() && onConvene(question.trim())}
            disabled={!question.trim()}
            className="bg-accent px-4 py-2 text-xs font-medium text-bg transition-opacity hover:opacity-90 disabled:opacity-40"
          >
            Convene Council
          </button>
        </div>
      </div>

      <div className="mono mt-5 mb-2 text-[10px] tracking-widest text-muted uppercase">
        Or pick a classic debate
      </div>
      <div className="flex flex-col gap-2">
        {SUGGESTED_QUESTIONS.map((q) => (
          <button
            key={q}
            onClick={() => onConvene(q)}
            className="border border-edge bg-bg px-3 py-2.5 text-left text-[13px] text-muted transition-colors hover:border-accent hover:text-fg"
          >
            {q}
          </button>
        ))}
      </div>
    </div>
  );
}

function Avatar({
  initials,
  dim,
  accent,
}: {
  initials: string;
  dim?: boolean;
  accent?: boolean;
}) {
  return (
    <div
      className={[
        "mono flex h-9 w-9 shrink-0 items-center justify-center border text-[9px] font-semibold tracking-wide",
        accent
          ? "border-accent bg-accent text-bg"
          : dim
            ? "border-edge text-muted"
            : "border-edge-strong text-fg",
      ].join(" ")}
    >
      {initials}
    </div>
  );
}

function VerdictList({ title, items }: { title: string; items: string[] }) {
  if (!items?.length) return null;
  return (
    <div className="mt-3">
      <div className="mono text-[10px] tracking-widest text-muted uppercase">
        {title}
      </div>
      <ul className="mt-1 space-y-1">
        {items.map((it, i) => (
          <li key={i} className="flex gap-2 text-[12px] leading-relaxed text-fg">
            <span className="text-accent">·</span>
            <span>{it}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Dots() {
  return (
    <motion.span
      aria-hidden
      animate={{ opacity: [0.2, 1, 0.2] }}
      transition={{ repeat: Infinity, duration: 1.3 }}
    >
      …
    </motion.span>
  );
}
