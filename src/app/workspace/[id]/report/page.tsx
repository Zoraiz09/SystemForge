"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useWorkspace } from "@/lib/store";
import { getProject } from "@/lib/persistence";
import { AGENT_LABELS } from "@/lib/prompts";
import { downloadReportPdf, reportPdfBlob } from "@/lib/reportPdf";
import { useAuth } from "@/lib/auth";
import { getCloudProject, uploadReport } from "@/lib/cloudProjects";
import { formatPkr, formatUsd, PROVIDER_LABELS, PROVIDERS } from "@/lib/cloud";
import type {
  AgentResult,
  AgentType,
  CloudPlan,
  Competitor,
  MarketAnalysis,
  Project,
} from "@/lib/types";

const AGENT_ORDER: AgentType[] = [
  "cost",
  "risk",
  "scaling",
  "roadmap",
  "apis",
  "database",
  "startup",
];

export default function ReportPage() {
  const router = useRouter();
  const params = useParams();
  const id = typeof params.id === "string" ? params.id : "";
  const storeProject = useWorkspace((s) => s.project);
  const [project, setProject] = useState<Project | null>(
    storeProject?.id === id ? storeProject : null,
  );
  const [downloading, setDownloading] = useState(false);
  const { user, ready } = useAuth();
  const [uploading, setUploading] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [shareError, setShareError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleUpload() {
    if (!project || uploading) return;
    setUploading(true);
    setShareError(null);
    try {
      const blob = await reportPdfBlob(project);
      setShareUrl(await uploadReport(project.id, blob));
    } catch (e) {
      setShareError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function handleDownload() {
    if (!project || downloading) return;
    setDownloading(true);
    try {
      await downloadReportPdf(project);
    } finally {
      setDownloading(false);
    }
  }

  useEffect(() => {
    if (project?.id === id) return;
    const stored = getProject(id);
    if (stored) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setProject(stored);
      return;
    }
    if (!ready || !user) return;
    let cancelled = false;
    getCloudProject(id).then((p) => {
      if (!cancelled && p) setProject(p);
    });
    return () => {
      cancelled = true;
    };
  }, [id, project, ready, user]);

  if (!project) {
    return (
      <div className="flex h-screen items-center justify-center bg-white text-neutral-500">
        <span className="text-sm">Loading report…</span>
      </div>
    );
  }

  const arch = project.architecture;
  const nodeLabel = (nid: string) =>
    arch.nodes.find((n) => n.id === nid)?.label ?? nid;

  // Collect analyses in a stable, readable order (system-level first).
  const analyses = collectAnalyses(project);

  return (
    <div className="min-h-screen bg-neutral-100 text-neutral-900 print:min-h-0 print:bg-white">
      {/* Toolbar */}
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-neutral-300 bg-white px-6 py-3">
        <button
          onClick={() => router.push(`/workspace/${id}`)}
          className="rounded border border-neutral-300 px-3 py-1.5 text-xs text-neutral-600 transition-colors hover:border-neutral-500 hover:text-neutral-900"
        >
          ← Back to workspace
        </button>
        <div className="flex items-center gap-3">
          <span className="hidden text-xs text-neutral-500 lg:inline">
            Preview below · download for the formatted PDF
          </span>
          {user && (
            <button
              onClick={handleUpload}
              disabled={uploading}
              title="Upload the PDF to Supabase Storage and get a share link (valid 7 days)"
              className="flex items-center gap-2 rounded border border-emerald-700 px-4 py-2 text-xs font-medium text-emerald-800 transition-colors hover:bg-emerald-50 disabled:opacity-60"
            >
              {uploading ? (
                <>
                  <span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-emerald-700 border-t-transparent" />
                  Uploading…
                </>
              ) : (
                <>☁ Save &amp; share link</>
              )}
            </button>
          )}
          <button
            onClick={handleDownload}
            disabled={downloading}
            className="flex items-center gap-2 rounded bg-emerald-700 px-4 py-2 text-xs font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {downloading ? (
              <>
                <span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-white border-t-transparent" />
                Generating…
              </>
            ) : (
              <>⤓ Download PDF</>
            )}
          </button>
        </div>
      </div>

      {(shareUrl || shareError) && (
        <div className="mx-auto mt-4 flex max-w-[820px] items-center gap-3 rounded border border-neutral-300 bg-white px-4 py-3 text-xs print:hidden">
          {shareError ? (
            <span className="text-red-600">{shareError}</span>
          ) : (
            <>
              <span className="shrink-0 font-semibold text-emerald-800">
                Saved to cloud storage ✓
              </span>
              <input
                readOnly
                value={shareUrl ?? ""}
                onFocus={(e) => e.currentTarget.select()}
                className="min-w-0 flex-1 rounded border border-neutral-300 px-2 py-1 text-neutral-600"
              />
              <button
                onClick={async () => {
                  await navigator.clipboard.writeText(shareUrl ?? "");
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                }}
                className="shrink-0 rounded border border-neutral-300 px-3 py-1 text-neutral-700 hover:border-neutral-500"
              >
                {copied ? "Copied" : "Copy link"}
              </button>
              <span className="hidden shrink-0 text-neutral-400 sm:inline">expires in 7 days</span>
            </>
          )}
        </div>
      )}

      {/* The document */}
      <article className="mx-auto max-w-[820px] bg-white px-12 py-12 print:max-w-none print:px-0 print:py-0">
        {/* Cover */}
        <header className="border-b-2 border-neutral-900 pb-6">
          <div className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.2em] text-emerald-700 uppercase">
            <span className="print-color inline-block h-2 w-2 bg-emerald-600" />
            SystemForge — Architecture Report
          </div>
          <h1 className="mt-3 text-3xl font-bold tracking-tight">
            {arch.projectName}
          </h1>
          <p className="mt-2 text-sm text-neutral-600">{project.idea}</p>
          <p className="mt-3 text-xs text-neutral-500">
            {arch.nodes.length} components · {arch.connections.length} connections
            · {analyses.length} analyses
            {project.marketAnalysis ? " · market analysis included" : ""}
            {project.cloudPlan ? " · cloud plan included" : ""}
          </p>
        </header>

        {/* Summary */}
        <Section title="System Summary">
          <p className="text-sm leading-relaxed text-neutral-700">
            {arch.summary}
          </p>
        </Section>

        {/* Architecture */}
        <Section title="Architecture — Components">
          <div className="space-y-3">
            {arch.nodes.map((n) => (
              <div
                key={n.id}
                className="break-inside-avoid rounded border border-neutral-200 p-3"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold">{n.label}</span>
                  <span className="font-mono text-[10px] tracking-widest text-neutral-500 uppercase">
                    {n.kind} · {n.complexity}
                  </span>
                </div>
                {n.purpose && (
                  <p className="mt-1 text-[13px] text-neutral-600">{n.purpose}</p>
                )}
                <div className="mt-1.5 flex flex-wrap gap-x-6 gap-y-1 text-[12px] text-neutral-500">
                  {n.recommendedStack.length > 0 && (
                    <span>
                      <strong className="text-neutral-700">Stack:</strong>{" "}
                      {n.recommendedStack.join(", ")}
                    </span>
                  )}
                  {n.dependencies.length > 0 && (
                    <span>
                      <strong className="text-neutral-700">Depends on:</strong>{" "}
                      {n.dependencies.map(nodeLabel).join(", ")}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Section>

        {/* Connections */}
        {arch.connections.length > 0 && (
          <Section title="Architecture — Connections">
            <ul className="space-y-1 font-mono text-[12px] text-neutral-700">
              {arch.connections.map((c, i) => (
                <li key={i}>
                  {nodeLabel(c.from)} → {nodeLabel(c.to)}
                  {c.label ? `  (${c.label})` : ""}
                </li>
              ))}
            </ul>
          </Section>
        )}

        {/* Architecture Score */}
        {project.score && (
          <Section title="Architecture Score">
            <div className="flex items-baseline gap-3">
              <span className="text-2xl font-bold text-neutral-900">
                {project.score.overall}
                <span className="text-base text-neutral-400">/100</span>
              </span>
              <span className="text-sm font-semibold text-emerald-700">
                Grade {project.score.grade}
              </span>
            </div>
            <p className="mt-1 text-[13px] text-neutral-700">
              {project.score.summary}
            </p>
            <div className="mt-3 space-y-2.5">
              {project.score.dimensions.map((d) => (
                <div key={d.name} className="break-inside-avoid">
                  <div className="flex items-baseline justify-between">
                    <span className="text-[13px] font-medium text-neutral-900">
                      {d.name}
                    </span>
                    <span className="font-mono text-[12px] text-neutral-500">
                      {d.score}/100
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 w-full bg-neutral-200">
                    <div
                      className="h-full bg-emerald-600"
                      style={{ width: `${d.score}%` }}
                    />
                  </div>
                  <p className="mt-1 text-[12px] text-neutral-600">
                    {d.rationale}
                  </p>
                </div>
              ))}
            </div>
            {project.score.recommendations.length > 0 && (
              <div className="mt-3">
                <div className="text-[10px] font-semibold tracking-widest text-emerald-700 uppercase">
                  To Improve
                </div>
                <ul className="mt-1 list-disc space-y-1 pl-5 text-[13px] text-neutral-700">
                  {project.score.recommendations.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
            )}
          </Section>
        )}

        {/* Analyses */}
        {analyses.length > 0 && (
          <Section title="On-Demand Analyses">
            <div className="space-y-6">
              {analyses.map(({ scopeLabel, result }, i) => (
                <AnalysisBlock
                  key={i}
                  heading={`${AGENT_LABELS[result.agent]} — ${scopeLabel}`}
                  result={result}
                />
              ))}
            </div>
          </Section>
        )}

        {/* Cloud */}
        {project.cloudPlan && (
          <Section title="Cloud Deployment Plan">
            <CloudBlock plan={project.cloudPlan} />
          </Section>
        )}

        {/* Market */}
        {project.marketAnalysis && (
          <Section title="Market & Competition (Pakistan)">
            <MarketBlock market={project.marketAnalysis} />
          </Section>
        )}

        <footer className="mt-12 border-t border-neutral-300 pt-4 text-center text-[11px] text-neutral-400">
          Generated by SystemForge · Transform ideas into software blueprints.
        </footer>
      </article>
    </div>
  );

  function collectAnalyses(p: Project): {
    scopeLabel: string;
    result: AgentResult;
  }[] {
    const out: { scopeLabel: string; result: AgentResult; order: number }[] = [];
    for (const [key, result] of Object.entries(p.analyses)) {
      const scope = key.split(":")[0];
      const scopeLabel =
        scope === "__global__" ? "System-wide" : nodeLabel(scope);
      const order = AGENT_ORDER.indexOf(result.agent);
      // system-level first, then by agent order
      out.push({
        scopeLabel,
        result,
        order: (scope === "__global__" ? 0 : 100) + (order < 0 ? 50 : order),
      });
    }
    out.sort((a, b) => a.order - b.order);
    return out.map(({ scopeLabel, result }) => ({ scopeLabel, result }));
  }
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-8">
      <h2 className="mb-3 break-after-avoid border-b border-neutral-200 pb-1 text-[11px] font-semibold tracking-[0.2em] text-neutral-500 uppercase">
        {title}
      </h2>
      {children}
    </section>
  );
}

function AnalysisBlock({
  heading,
  result,
}: {
  heading: string;
  result: AgentResult;
}) {
  return (
    <div>
      <h3 className="break-after-avoid text-sm font-bold text-neutral-900">
        {heading}
      </h3>
      {result.summary && (
        <p className="mt-1 text-[13px] leading-relaxed text-neutral-700">
          {result.summary}
        </p>
      )}
      <div className="mt-2 space-y-3">
        {result.sections.map((s, i) => (
          <div key={i} className="break-inside-avoid">
            <div className="text-[11px] font-semibold tracking-widest text-emerald-700 uppercase">
              {s.heading}
            </div>
            {s.body && (
              <p className="mt-0.5 text-[12px] leading-relaxed text-neutral-600">
                {s.body}
              </p>
            )}
            {s.items && s.items.length > 0 && (
              <ul className="mt-1 space-y-1">
                {s.items.map((it, j) => (
                  <li key={j} className="text-[12px] text-neutral-700">
                    <span className="font-medium">{it.label}</span>
                    {it.value ? (
                      <span className="text-neutral-500"> — {it.value}</span>
                    ) : null}
                    {it.detail ? (
                      <div className="text-neutral-500">{it.detail}</div>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function MarketBlock({ market }: { market: MarketAnalysis }) {
  return (
    <div className="space-y-4">
      <p className="text-[13px] leading-relaxed text-neutral-700">
        {market.overview}
      </p>
      <p className="text-[12px] text-neutral-500">
        <strong>Market:</strong> {market.marketSize} · <strong>Threat:</strong>{" "}
        {market.threatLevel} — {market.threatRationale}
      </p>

      <div>
        <div className="mb-2 text-[11px] font-semibold tracking-widest text-emerald-700 uppercase">
          Competitive Landscape
        </div>
        <div className="space-y-3">
          {market.competitors.map((c, i) => (
            <CompetitorRow key={i} c={c} />
          ))}
        </div>
      </div>

      <div className="print-color break-inside-avoid rounded border border-emerald-200 bg-emerald-50 p-3">
        <div className="mb-1 text-[11px] font-semibold tracking-widest text-emerald-700 uppercase">
          The Opening
        </div>
        <p className="text-[13px] leading-relaxed text-neutral-800">
          {market.gap}
        </p>
      </div>

      <div>
        <div className="mb-1 text-[11px] font-semibold tracking-widest text-neutral-500 uppercase">
          How You Stand Out
        </div>
        <ul className="list-disc space-y-1 pl-5 text-[13px] text-neutral-700">
          {market.differentiation.map((d, i) => (
            <li key={i}>{d}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function CompetitorRow({ c }: { c: Competitor }) {
  return (
    <div className="break-inside-avoid rounded border border-neutral-200 p-3">
      <div className="flex items-center justify-between">
        <span className="font-semibold text-neutral-900">{c.name}</span>
        <span className="font-mono text-[10px] tracking-widest text-neutral-500 uppercase">
          {c.category}
        </span>
      </div>
      {c.description && (
        <p className="mt-0.5 text-[12px] text-neutral-600">{c.description}</p>
      )}
      <div className="mt-2 grid grid-cols-2 gap-4">
        <div>
          <div className="text-[10px] font-semibold tracking-widest text-neutral-500 uppercase">
            Strengths
          </div>
          <ul className="mt-0.5 space-y-0.5 text-[12px] text-neutral-700">
            {c.strengths.map((s, i) => (
              <li key={i}>+ {s}</li>
            ))}
          </ul>
        </div>
        <div>
          <div className="text-[10px] font-semibold tracking-widest text-neutral-500 uppercase">
            Weaknesses
          </div>
          <ul className="mt-0.5 space-y-0.5 text-[12px] text-neutral-700">
            {c.weaknesses.map((w, i) => (
              <li key={i}>– {w}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function CloudBlock({ plan }: { plan: CloudPlan }) {
  return (
    <div className="space-y-4 text-sm text-neutral-700">
      <p className="leading-relaxed">{plan.summary}</p>
      <p className="text-xs text-neutral-600">
        <strong>Deployment model:</strong> {plan.deploymentModel} cloud —{" "}
        {plan.deploymentRationale}
        <br />
        <strong>Recommended provider:</strong>{" "}
        {PROVIDER_LABELS[plan.recommendedProvider]} — {plan.providerRationale}
        <br />
        <strong>Region:</strong> {plan.region} — {plan.regionRationale}
      </p>
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr className="border-b border-neutral-300 text-left text-neutral-500">
            <th className="py-1 pr-2">Component</th>
            <th className="py-1 pr-2">Model</th>
            {PROVIDERS.map((p) => (
              <th key={p} className="py-1 pr-2">
                {PROVIDER_LABELS[p]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {plan.mappings.map((m) => (
            <tr key={m.nodeId} className="break-inside-avoid border-b border-neutral-200 align-top">
              <td className="py-1.5 pr-2 font-semibold text-neutral-900">{m.nodeLabel}</td>
              <td className="py-1.5 pr-2">{m.serviceModel}</td>
              {PROVIDERS.map((p) => (
                <td key={p} className="py-1.5 pr-2">
                  {m[p]}
                  <div className="text-neutral-500">{formatUsd(m.monthlyUsd[p])}/mo</div>
                </td>
              ))}
            </tr>
          ))}
          <tr className="font-semibold text-neutral-900">
            <td className="py-1.5 pr-2" colSpan={2}>
              Total / month
            </td>
            {PROVIDERS.map((p) => (
              <td key={p} className="py-1.5 pr-2">
                {formatUsd(plan.totals[p])}
                <div className="font-normal text-neutral-500">≈ {formatPkr(plan.totals[p])}</div>
              </td>
            ))}
          </tr>
        </tbody>
      </table>
      <div className="grid grid-cols-2 gap-6 text-xs">
        <SimpleList title="Scaling strategy" items={plan.scalingStrategy} />
        <SimpleList title="Security practices" items={plan.securityPractices} />
        <SimpleList title="Provider is responsible for" items={plan.sharedResponsibility.provider} />
        <SimpleList title="Team is responsible for" items={plan.sharedResponsibility.customer} />
      </div>
    </div>
  );
}

function SimpleList({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <div className="break-inside-avoid">
      <div className="mb-1 font-semibold text-neutral-900">{title}</div>
      <ul className="list-disc space-y-0.5 pl-4">
        {items.map((it, i) => (
          <li key={i}>{it}</li>
        ))}
      </ul>
    </div>
  );
}
