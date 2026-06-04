"use client";

import { analysisKey, useWorkspace } from "@/lib/store";
import { AGENT_LABELS } from "@/lib/prompts";
import type { AgentType, ArchNode } from "@/lib/types";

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
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-5">
        {/* Node detail block */}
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

        {/* Architecture Council — flagship multi-agent feature */}
        <button
          onClick={openCouncil}
          className="group mono mt-7 flex w-full items-center justify-between border border-accent/50 bg-accent-dim px-3 py-3 text-left text-xs text-fg transition-colors hover:border-accent"
        >
          <span className="flex items-center gap-2">
            <span className="text-accent">⚖</span>
            Convene Architecture Council
          </span>
          <span className="text-accent transition-transform group-hover:translate-x-0.5">
            →
          </span>
        </button>
        <p className="mono mt-1.5 text-[10px] leading-relaxed text-muted/70">
          Have the specialists debate a design decision and reach a verdict.
        </p>

        {/* Market & Competition — dedicated competitive analysis */}
        <button
          onClick={() => runMarket()}
          className="group mono mt-3 flex w-full items-center justify-between border border-accent/50 bg-accent-dim px-3 py-3 text-left text-xs text-fg transition-colors hover:border-accent"
        >
          <span className="flex items-center gap-2">
            <span className="text-accent">◎</span>
            Market &amp; Competition
          </span>
          <span className="text-accent transition-transform group-hover:translate-x-0.5">
            →
          </span>
        </button>
        <p className="mono mt-1.5 text-[10px] leading-relaxed text-muted/70">
          See the competitors you&apos;d face in Pakistan and where you can win.
        </p>

        {/* Architecture Score — graded evaluation */}
        <button
          onClick={() => runScore()}
          className="group mono mt-3 flex w-full items-center justify-between border border-accent/50 bg-accent-dim px-3 py-3 text-left text-xs text-fg transition-colors hover:border-accent"
        >
          <span className="flex items-center gap-2">
            <span className="text-accent">★</span>
            Architecture Score
          </span>
          <span className="text-accent transition-transform group-hover:translate-x-0.5">
            →
          </span>
        </button>
        <p className="mono mt-1.5 text-[10px] leading-relaxed text-muted/70">
          Grade scalability, security, maintainability &amp; cost efficiency.
        </p>

        {/* Actions */}
        <div className="mono mt-7 mb-3 text-[11px] tracking-widest text-muted uppercase">
          Generate Insights
        </div>
        <div className="flex flex-col gap-2">
          {agents.map((agent) => {
            const key = analysisKey(agent, scopeId);
            const isPending = pending[key];
            const isDone = Boolean(project.analyses[key]);
            const isActive =
              active?.agent === agent && active?.scopeId === scopeId;
            return (
              <button
                key={agent}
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
              </button>
            );
          })}
        </div>

        {!node && (
          <p className="mono mt-5 text-[11px] leading-relaxed text-muted/70">
            Tip: click any node on the canvas to analyze it specifically.
          </p>
        )}
      </div>
    </aside>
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
