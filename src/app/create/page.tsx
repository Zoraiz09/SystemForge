"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { useWorkspace } from "@/lib/store";
import { BackButton } from "@/components/BackButton";
import { AuthButton } from "@/components/AuthButton";
import type { Architecture } from "@/lib/types";

const EXAMPLES = [
  "An AI-powered freelancing marketplace for students",
  "A habit tracker with social accountability",
  "A SaaS tool for invoicing and time tracking",
];

export default function CreatePage() {
  const router = useRouter();
  const initProject = useWorkspace((s) => s.initProject);
  const [idea, setIdea] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function generate() {
    const trimmed = idea.trim();
    if (!trimmed || loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idea: trimmed }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.error || `Request failed (${res.status})`);
      }
      const data = (await res.json()) as { architecture: Architecture };
      const project = initProject(trimmed, data.architecture);
      router.push(`/workspace/${project.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
      setLoading(false);
    }
  }

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center px-6">
      {/* top-left back */}
      <div className="absolute top-5 left-5 z-10">
        <BackButton href="/" label="Home" />
      </div>
      <div className="absolute top-5 right-5 z-10">
        <AuthButton />
      </div>

      {/* faint grid backdrop */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.18]"
        style={{
          backgroundImage:
            "linear-gradient(var(--edge) 1px, transparent 1px), linear-gradient(90deg, var(--edge) 1px, transparent 1px)",
          backgroundSize: "44px 44px",
        }}
      />

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="relative z-10 w-full max-w-2xl"
      >
        <div className="mb-10 text-center">
          <div className="mono mb-3 flex items-center justify-center gap-2 text-xs tracking-[0.25em] text-muted uppercase">
            <span className="inline-block h-2 w-2 bg-accent" />
            SystemForge
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-fg sm:text-4xl">
            Describe the software you want to build
          </h1>
          <p className="mono mt-3 text-sm text-muted">
            Transform ideas into software blueprints.
          </p>
        </div>

        <div className="border border-edge bg-panel p-2">
          <textarea
            value={idea}
            onChange={(e) => setIdea(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) generate();
            }}
            placeholder="e.g. An AI-powered freelancing marketplace for students"
            rows={3}
            autoFocus
            className="w-full resize-none bg-transparent px-3 py-3 text-fg placeholder:text-muted/60 focus:outline-none"
          />
          <div className="flex items-center justify-between gap-3 px-1 pt-1">
            <span className="mono text-[11px] text-muted">⌘/Ctrl + ↵</span>
            <motion.button
              onClick={generate}
              disabled={loading || !idea.trim()}
              whileHover={{ scale: idea.trim() && !loading ? 1.03 : 1 }}
              whileTap={{ scale: idea.trim() && !loading ? 0.97 : 1 }}
              className="bg-accent px-5 py-2.5 text-sm font-medium text-bg transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {loading ? "Generating…" : "Generate Architecture"}
            </motion.button>
          </div>
        </div>

        <AnimatePresence>
          {error && (
            <motion.p
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mono mt-3 text-xs text-red-400"
            >
              {error}
            </motion.p>
          )}
        </AnimatePresence>

        <motion.div
          variants={{ show: { transition: { staggerChildren: 0.06, delayChildren: 0.2 } } }}
          initial="hidden"
          animate="show"
          className="mt-5 flex flex-wrap gap-2"
        >
          {EXAMPLES.map((ex) => (
            <motion.button
              key={ex}
              variants={{
                hidden: { opacity: 0, y: 6 },
                show: { opacity: 1, y: 0 },
              }}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => setIdea(ex)}
              className="mono border border-edge px-3 py-1.5 text-xs text-muted transition-colors hover:border-edge-strong hover:text-fg"
            >
              {ex}
            </motion.button>
          ))}
        </motion.div>
      </motion.div>

      {/* Full-screen generating overlay */}
      <AnimatePresence>
        {loading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-bg/85 backdrop-blur-sm"
          >
            <span className="inline-block h-8 w-8 animate-spin border-2 border-accent border-t-transparent" />
            <div className="mono mt-5 text-sm text-fg">
              Designing your architecture
            </div>
            <div className="mono mt-1 text-[11px] text-muted">
              The architect agent is analyzing your idea…
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
