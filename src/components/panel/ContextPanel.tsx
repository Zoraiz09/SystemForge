"use client";

import { AnimatePresence, motion } from "framer-motion";
import { analysisKey, useWorkspace } from "@/lib/store";
import { AGENT_LABELS } from "@/lib/prompts";
import { formatUsd, PROVIDER_LABELS, PROVIDERS } from "@/lib/cloud";
import type { AgentType, ArchNode, CloudPlan } from "@/lib/types";

// Which agents apply when a single node is selected vs. the whole system.
const NODE_AGENTS: AgentType[] = ["cost", "risk", "scaling", "apis", "database"];
const SYSTEM_AGENTS: AgentType[] = [
  "cost",
  "risk",
  "scaling",
  "roadmap",
  "startup",
];

export function ContextPanel() {
  const project = useWorkspace((s) => s.project);
  const selectedNodeId = useWorkspace((s) => s.selectedNodeId);
  const pending = useWorkspace((s) => s.pending);
  const active = useWorkspace((s) => s.active);
  const runAgent = useWorkspace((s) => s.runAgent);
  const openCouncil = useWorkspace((s) => s.openCouncil);
  const runMarket = useWorkspace((s) => s.runMarket);
  const runScore = useWorkspace((s) => s.runScore);
  const runCloud = useWorkspace((s) => s.runCloud);

  if (!project) return null;

  const node: ArchNode | undefined = selectedNodeId
    ? project.architecture.nodes.find((n) => n.id === selectedNodeId)
    : undefined;

  const agents = node ? NODE_AGENTS : SYSTEM_AGENTS;
  const scopeId = node?.id;

  return (
    <aside className="flex h-full flex-col border-l border-edge bg-panel">
      {/* Header */}
      <div className="border-b border-edge px-5 py-4">
        <AnimatePresence mode="wait">
          <motion.div
            key={node ? node.id : "system"}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18 }}
          >
            {node ? (
              <>
                <div className="mono text-[11px] tracking-widest text-accent uppercase">
                  {node.kind}
                </div>
                <h2 className="mt-1 text-base font-semibold text-fg">
                  {node.label}
                </h2>
              </>
            ) : (
              <>
                <div className="mono text-[11px] tracking-widest text-muted uppercase">
                  System Overview
                </div>
                <h2 className="mt-1 truncate text-base font-semibold text-fg">
                  {project.architecture.projectName}
                </h2>
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-5">
        {/* Node detail block */}
        <AnimatePresence mode="wait">
          <motion.div
            key={node ? node.id : "summary"}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
          >
            {node ? (
              <div className="space-y-4">
                <Field label="Purpose" value={node.purpose} />
                <Field label="Complexity" value={node.complexity} mono />
                <Field
                  label="Recommended Stack"
                  value={node.recommendedStack.join(", ") || "—"}
                  mono
                />
                <Field
                  label="Dependencies"
                  value={
                    node.dependencies.length
                      ? node.dependencies
                          .map(
                            (d) =>
                              project.architecture.nodes.find((n) => n.id === d)
                                ?.label ?? d,
                          )
                          .join(", ")
                      : "None"
                  }
                  mono
                />
              </div>
            ) : (
              <p className="text-[13px] leading-relaxed text-muted">
                {project.architecture.summary}
              </p>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Key feature: cloud deployment plan */}
        <CloudCard nodeId={node?.id} onOpen={() => runCloud()} />

        {/* Flagship features */}
        <div className="mt-7 space-y-3">
          <FlagshipButton
            icon="⚖"
            label="Convene Architecture Council"
            hint="Have the specialists debate a design decision and reach a verdict."
            onClick={openCouncil}
          />
          <FlagshipButton
            icon="◎"
            label="Market & Competition"
            hint="See the competitors you'd face in Pakistan and where you can win."
            onClick={() => runMarket()}
          />
          <FlagshipButton
            icon="★"
            label="Architecture Score"
            hint="Grade scalability, security, maintainability & cost efficiency."
            onClick={() => runScore()}
          />
        </div>

        {/* Actions */}
        <div className="mono mt-7 mb-3 text-[11px] tracking-widest text-muted uppercase">
          Generate Insights
        </div>
        <motion.div
          className="flex flex-col gap-2"
          variants={{ show: { transition: { staggerChildren: 0.05 } } }}
          initial="hidden"
          animate="show"
          key={scopeId ?? "system"}
        >
          {agents.map((agent) => {
            const key = analysisKey(agent, scopeId);
            const isPending = pending[key];
            const isDone = Boolean(project.analyses[key]);
            const isActive =
              active?.agent === agent && active?.scopeId === scopeId;
            return (
              <motion.button
                key={agent}
                variants={{
                  hidden: { opacity: 0, x: 8 },
                  show: { opacity: 1, x: 0 },
                }}
                whileHover={{ x: 2 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => runAgent(agent)}
                disabled={isPending}
                className={[
                  "mono flex items-center justify-between border px-3 py-2.5 text-left text-xs transition-colors",
                  isActive
                    ? "border-accent bg-accent-dim text-fg"
                    : "border-edge text-muted hover:border-edge-strong hover:text-fg",
                ].join(" ")}
              >
                <span className="truncate">{AGENT_LABELS[agent]}</span>
                {isPending ? (
                  <Spinner />
                ) : isDone ? (
                  <span className="text-accent">●</span>
                ) : (
                  <span className="text-edge-strong">→</span>
                )}
              </motion.button>
            );
          })}
        </motion.div>

        {!node && (
          <p className="mono mt-5 text-[11px] leading-relaxed text-muted/70">
            Tip: click any node on the canvas to analyze it specifically.
          </p>
        )}
      </div>
    </aside>
  );
}

function FlagshipButton({
  icon,
  label,
  hint,
  onClick,
}: {
  icon: string;
  label: string;
  hint: string;
  onClick: () => void;
}) {
  return (
    <div>
      <motion.button
        onClick={onClick}
        whileHover={{ x: 2 }}
        whileTap={{ scale: 0.98 }}
        className="group mono flex w-full items-center justify-between border border-accent/50 bg-accent-dim px-3 py-3 text-left text-xs text-fg transition-colors hover:border-accent"
      >
        <span className="flex items-center gap-2">
          <span className="text-accent">{icon}</span>
          {label}
        </span>
        <span className="text-accent transition-transform group-hover:translate-x-0.5">
          →
        </span>
      </motion.button>
      <p className="mono mt-1.5 text-[10px] leading-relaxed text-muted/70">
        {hint}
      </p>
    </div>
  );
}

function Field({
  label,
  value,
  mono,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div>
      <div className="mono text-[10px] tracking-widest text-muted uppercase">
        {label}
      </div>
      <div
        className={["mt-1 text-[13px] leading-relaxed text-fg", mono ? "mono" : ""].join(
          " ",
        )}
      >
        {value}
      </div>
    </div>
  );
}

function Spinner() {
  return (
    <span className="inline-block h-3 w-3 animate-spin border border-accent border-t-transparent" />
  );
}

function CloudCard({ nodeId, onOpen }: { nodeId?: string; onOpen: () => void }) {
  const plan: CloudPlan | undefined = useWorkspace((s) => s.project?.cloudPlan);
  const pending = useWorkspace((s) => s.cloudPending);
  const error = useWorkspace((s) => s.cloudError);
  const mapping = nodeId ? plan?.mappings.find((m) => m.nodeId === nodeId) : undefined;
  const best = plan?.recommendedProvider;

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className="mt-7 border border-accent bg-accent-dim"
    >
      <div className="flex items-center justify-between border-b border-accent/40 px-3 py-2">
        <span className="mono text-[10px] tracking-widest text-accent uppercase">
          ☁ Key Feature
        </span>
        <span className="mono text-[10px] text-muted">
          {plan ? "Ready" : pending ? "Preparing…" : error ? "Failed" : ""}
        </span>
      </div>
      <div className="px-3 py-3">
        <div className="text-sm font-semibold text-fg">Cloud Deployment Plan</div>
        {mapping ? (
          <div className="mt-2 space-y-1">
            <div className="mono text-[10px] text-muted">
              {mapping.nodeLabel} · {mapping.serviceModel}
            </div>
            {PROVIDERS.map((p) => (
              <div key={p} className="mono flex justify-between gap-2 text-[11px]">
                <span className={p === best ? "text-accent" : "text-muted"}>
                  {PROVIDER_LABELS[p]}
                </span>
                <span className="truncate text-right text-fg" title={mapping[p]}>
                  {mapping[p]}
                </span>
              </div>
            ))}
          </div>
        ) : plan && best ? (
          <div className="mono mt-2 text-[11px] leading-relaxed text-muted">
            Best fit <span className="text-fg">{PROVIDER_LABELS[best]}</span> ·{" "}
            <span className="text-fg">{formatUsd(plan.totals[best])}/mo</span>
            {plan.region && <div className="truncate">{plan.region}</div>}
          </div>
        ) : (
          <p className="mono mt-1.5 text-[10px] leading-relaxed text-muted">
            {pending
              ? "Mapping your system onto AWS, Azure & Google Cloud…"
              : "Map every component to AWS, Azure & GCP, compare costs, export Terraform."}
          </p>
        )}
        <motion.button
          onClick={onOpen}
          whileTap={{ scale: 0.98 }}
          className="mono mt-3 flex w-full items-center justify-between bg-accent px-3 py-2 text-[11px] font-medium text-bg transition-opacity hover:opacity-90"
        >
          {plan ? "Open plan, costs & Terraform" : pending ? "View progress" : "Generate cloud plan"}
          <span>→</span>
        </motion.button>
      </div>
    </motion.div>
  );
}
