import { AGENT_LABELS } from "./prompts";
import { formatPkr, formatUsd, PROVIDER_LABELS, PROVIDERS } from "./cloud";
import type { AgentResult, AgentType, Project } from "./types";

const ACCENT = "#047857"; // emerald-700
const INK = "#111111";
const TEXT = "#374151";
const MUTED = "#6b7280";
const LINE = "#e5e7eb";

const AGENT_ORDER: AgentType[] = [
  "cost",
  "risk",
  "scaling",
  "roadmap",
  "apis",
  "database",
  "startup",
];

/** Generate the report PDF for a project and trigger a direct download. */
export async function downloadReportPdf(project: Project) {
  // Dynamic, client-only import keeps pdfmake out of SSR and the main bundle.
  const pdfMakeModule = await import("pdfmake/build/pdfmake");
  const pdfFontsModule = await import("pdfmake/build/vfs_fonts");

  /* eslint-disable @typescript-eslint/no-explicit-any */
  const pdfMake: any =
    (pdfMakeModule as any).default ?? pdfMakeModule;
  const fonts: any = pdfFontsModule as any;
  const vfs =
    fonts.vfs ??
    fonts.default?.vfs ??
    fonts.pdfMake?.vfs ??
    fonts.default?.pdfMake?.vfs;
  if (vfs) pdfMake.vfs = vfs;
  /* eslint-enable @typescript-eslint/no-explicit-any */

  // pdfmake mutates the content/data arrays it is given in place (rewriting
  // list strings into internal node objects). Build from a deep clone so it
  // never corrupts the live project state held by the React store.
  const safe: Project = JSON.parse(JSON.stringify(project));
  const dd = buildDocDefinition(safe);
  pdfMake.createPdf(dd).download(`${fileSlug(safe.name)}-report.pdf`);
}

/** Generate the report PDF as a Blob (for uploading to cloud storage). */
export async function reportPdfBlob(project: Project): Promise<Blob> {
  const pdfMakeModule = await import("pdfmake/build/pdfmake");
  const pdfFontsModule = await import("pdfmake/build/vfs_fonts");
  /* eslint-disable @typescript-eslint/no-explicit-any */
  const pdfMake: any = (pdfMakeModule as any).default ?? pdfMakeModule;
  const fonts: any = pdfFontsModule as any;
  const vfs =
    fonts.vfs ?? fonts.default?.vfs ?? fonts.pdfMake?.vfs ?? fonts.default?.pdfMake?.vfs;
  if (vfs) pdfMake.vfs = vfs;
  /* eslint-enable @typescript-eslint/no-explicit-any */
  const safe: Project = JSON.parse(JSON.stringify(project));
  return pdfMake.createPdf(buildDocDefinition(safe)).getBlob();
}

/* eslint-disable @typescript-eslint/no-explicit-any */
function buildDocDefinition(project: Project): any {
  const arch = project.architecture;
  const nodeLabel = (id: string) =>
    arch.nodes.find((n) => n.id === id)?.label ?? id;

  const content: any[] = [];

  // ---- Cover ----
  content.push(
    { text: "SYSTEMFORGE — ARCHITECTURE REPORT", style: "eyebrow" },
    { text: arch.projectName, style: "title" },
    { text: project.idea, style: "subtitle" },
    {
      text: `${arch.nodes.length} components  ·  ${arch.connections.length} connections  ·  ${Object.keys(project.analyses).length} analyses${project.marketAnalysis ? "  ·  market analysis included" : ""}${project.cloudPlan ? "  ·  cloud plan included" : ""}`,
      style: "meta",
    },
    rule(INK, 1.4, 8),
  );

  // ---- Summary ----
  content.push(sectionLabel("System Summary"));
  content.push({ text: arch.summary, style: "body", margin: [0, 0, 0, 4] });

  // ---- Architecture: components ----
  content.push(sectionLabel("Architecture — Components"));
  arch.nodes.forEach((n, i) => {
    content.push({
      columns: [
        { text: n.label, style: "itemTitle", width: "*" },
        {
          text: `${n.kind.toUpperCase()} · ${n.complexity}`,
          style: "tag",
          alignment: "right",
          width: "auto",
        },
      ],
      margin: [0, i === 0 ? 0 : 6, 0, 1],
    });
    if (n.purpose) content.push({ text: n.purpose, style: "body" });
    const facts: string[] = [];
    if (n.recommendedStack.length)
      facts.push(`Stack: ${n.recommendedStack.join(", ")}`);
    if (n.dependencies.length)
      facts.push(`Depends on: ${n.dependencies.map(nodeLabel).join(", ")}`);
    if (facts.length)
      content.push({ text: facts.join("    "), style: "muted", margin: [0, 1, 0, 0] });
    content.push(rule(LINE, 0.5, 6, 4));
  });

  // ---- Architecture: connections ----
  if (arch.connections.length) {
    content.push(sectionLabel("Architecture — Connections"));
    content.push({
      ul: arch.connections.map(
        (c) =>
          `${nodeLabel(c.from)} → ${nodeLabel(c.to)}${c.label ? `  (${c.label})` : ""}`,
      ),
      style: "mono",
      margin: [0, 0, 0, 2],
    });
  }

  // ---- Architecture Score ----
  if (project.score) {
    const sc = project.score;
    content.push(sectionLabel("Architecture Score"));
    content.push({
      text: [
        { text: `Overall ${sc.overall}/100`, bold: true, color: INK, fontSize: 13 },
        { text: `    Grade ${sc.grade}`, bold: true, color: ACCENT },
      ],
      margin: [0, 0, 0, 2],
    });
    content.push({ text: sc.summary, style: "body", margin: [0, 0, 0, 4] });
    sc.dimensions.forEach((d) => {
      content.push({
        text: [
          { text: `${d.name}: `, bold: true, color: INK },
          { text: `${d.score}/100`, color: MUTED },
        ],
        style: "body",
        margin: [0, 2, 0, 0],
      });
      content.push({ text: d.rationale, style: "muted" });
    });
    if (sc.recommendations.length) {
      content.push({ text: "TO IMPROVE", style: "sectionHead" });
      content.push({ ul: [...sc.recommendations], style: "body" });
    }
  }

  // ---- Analyses ----
  const analyses = collectAnalyses(project, nodeLabel);
  if (analyses.length) {
    content.push(sectionLabel("On-Demand Analyses"));
    analyses.forEach(({ scopeLabel, result }) => {
      content.push({
        text: `${AGENT_LABELS[result.agent]} — ${scopeLabel}`,
        style: "analysisHead",
      });
      if (result.summary)
        content.push({ text: result.summary, style: "body", margin: [0, 1, 0, 3] });
      result.sections.forEach((s) => {
        content.push({ text: s.heading.toUpperCase(), style: "sectionHead" });
        if (s.body) content.push({ text: s.body, style: "muted", margin: [0, 0, 0, 2] });
        if (s.items?.length) {
          s.items.forEach((it) => {
            const parts: any[] = [{ text: it.label, bold: true, color: INK }];
            if (it.value) parts.push({ text: `  —  ${it.value}`, color: MUTED });
            content.push({ text: parts, style: "body", margin: [0, 1, 0, 0] });
            if (it.detail)
              content.push({ text: it.detail, style: "muted", margin: [0, 0, 0, 1] });
          });
        }
      });
    });
  }

  // ---- Cloud ----
  if (project.cloudPlan) {
    const c = project.cloudPlan;
    content.push(sectionLabel("Cloud Deployment Plan"));
    content.push({ text: c.summary, style: "body", margin: [0, 0, 0, 4] });
    const kv = (k: string, v: string) => ({
      text: [
        { text: `${k}: `, bold: true, color: INK },
        { text: v, color: MUTED },
      ],
      style: "body",
      margin: [0, 0, 0, 2],
    });
    content.push(kv("Deployment model", `${c.deploymentModel} cloud — ${c.deploymentRationale}`));
    content.push(kv("Recommended provider", `${PROVIDER_LABELS[c.recommendedProvider]} — ${c.providerRationale}`));
    content.push(kv("Region", `${c.region} — ${c.regionRationale}`));

    const cell = (text: any, opts: any = {}) => ({ text, style: "mini", ...opts });
    content.push({
      table: {
        headerRows: 1,
        widths: ["*", "auto", "*", "*", "*"],
        body: [
          [
            cell("COMPONENT", { style: "miniHead" }),
            cell("MODEL", { style: "miniHead" }),
            ...PROVIDERS.map((p) => cell(PROVIDER_LABELS[p].toUpperCase(), { style: "miniHead" })),
          ],
          ...c.mappings.map((m) => [
            cell(m.nodeLabel, { bold: true, color: INK }),
            cell(m.serviceModel),
            ...PROVIDERS.map((p) =>
              cell([
                { text: `${m[p]}\n` },
                { text: `${formatUsd(m.monthlyUsd[p])}/mo`, color: MUTED },
              ]),
            ),
          ]),
          [
            cell("Total / month", { bold: true, color: INK, colSpan: 2 }),
            {},
            ...PROVIDERS.map((p) =>
              cell(`${formatUsd(c.totals[p])}  (≈ ${formatPkr(c.totals[p])})`, { bold: true, color: INK }),
            ),
          ],
        ],
      },
      layout: "lightHorizontalLines",
      margin: [0, 6, 0, 4],
    });
    const lists: [string, string[]][] = [
      ["SCALING STRATEGY", c.scalingStrategy],
      ["SECURITY PRACTICES", c.securityPractices],
      ["PROVIDER IS RESPONSIBLE FOR", c.sharedResponsibility.provider],
      ["TEAM IS RESPONSIBLE FOR", c.sharedResponsibility.customer],
    ];
    for (const [title, items] of lists) {
      if (!items.length) continue;
      content.push({ text: title, style: "sectionHead" });
      content.push({ ul: items, style: "body" });
    }
  }

  // ---- Market ----
  if (project.marketAnalysis) {
    const m = project.marketAnalysis;
    content.push(sectionLabel("Market & Competition (Pakistan)"));
    content.push({ text: m.overview, style: "body", margin: [0, 0, 0, 3] });
    content.push({
      text: [
        { text: "Market: ", bold: true, color: INK },
        { text: m.marketSize, color: MUTED },
        { text: "    Threat: ", bold: true, color: INK },
        { text: `${m.threatLevel} — ${m.threatRationale}`, color: MUTED },
      ],
      style: "body",
      margin: [0, 0, 0, 4],
    });

    content.push({ text: "COMPETITIVE LANDSCAPE", style: "sectionHead" });
    m.competitors.forEach((c, i) => {
      content.push({
        columns: [
          { text: c.name, style: "itemTitle", width: "*" },
          { text: c.category.toUpperCase(), style: "tag", alignment: "right", width: "auto" },
        ],
        margin: [0, i === 0 ? 2 : 6, 0, 1],
      });
      if (c.description) content.push({ text: c.description, style: "muted" });
      content.push({
        columns: [
          {
            width: "*",
            stack: [
              { text: "STRENGTHS", style: "miniHead" },
              { ul: c.strengths, style: "mini" },
            ],
          },
          {
            width: "*",
            stack: [
              { text: "WEAKNESSES", style: "miniHead" },
              { ul: c.weaknesses, style: "mini" },
            ],
          },
        ],
        columnGap: 16,
        margin: [0, 2, 0, 0],
      });
      content.push(rule(LINE, 0.5, 6, 0));
    });

    content.push({ text: "THE OPENING", style: "sectionHead" });
    content.push({ text: m.gap, style: "body", margin: [0, 0, 0, 4] });
    content.push({ text: "HOW YOU STAND OUT", style: "sectionHead" });
    content.push({ ul: m.differentiation, style: "body" });
  }

  return {
    pageSize: "A4",
    pageMargins: [44, 44, 44, 48],
    info: { title: `${arch.projectName} — SystemForge Report` },
    content,
    defaultStyle: { font: "Roboto", fontSize: 9, color: TEXT, lineHeight: 1.25 },
    footer: (currentPage: number, pageCount: number) => ({
      columns: [
        { text: "Generated by SystemForge", style: "muted", margin: [44, 0, 0, 0] },
        {
          text: `${currentPage} / ${pageCount}`,
          alignment: "right",
          style: "muted",
          margin: [0, 0, 44, 0],
        },
      ],
      margin: [0, 12, 0, 0],
    }),
    styles: {
      eyebrow: { fontSize: 8, bold: true, color: ACCENT, characterSpacing: 1, margin: [0, 0, 0, 4] },
      title: { fontSize: 22, bold: true, color: INK, margin: [0, 0, 0, 2] },
      subtitle: { fontSize: 10, color: MUTED, margin: [0, 0, 0, 6] },
      meta: { fontSize: 8, color: MUTED },
      h2: { fontSize: 9, bold: true, color: MUTED, characterSpacing: 1 },
      itemTitle: { fontSize: 11, bold: true, color: INK },
      analysisHead: { fontSize: 12, bold: true, color: INK, margin: [0, 10, 0, 1] },
      sectionHead: { fontSize: 8, bold: true, color: ACCENT, characterSpacing: 1, margin: [0, 6, 0, 2] },
      tag: { fontSize: 7, color: MUTED, characterSpacing: 1 },
      body: { fontSize: 9, color: TEXT },
      muted: { fontSize: 8, color: MUTED },
      mono: { fontSize: 8.5, color: TEXT },
      miniHead: { fontSize: 7, bold: true, color: MUTED, characterSpacing: 1, margin: [0, 0, 0, 1] },
      mini: { fontSize: 8.5, color: TEXT },
    },
  };
}

/** A horizontal rule via canvas. */
function rule(color: string, w: number, top = 0, bottom = 0): any {
  return {
    canvas: [{ type: "line", x1: 0, y1: 0, x2: 507, y2: 0, lineWidth: w, lineColor: color }],
    margin: [0, top, 0, bottom],
  };
}

function sectionLabel(text: string): any {
  return { text: text.toUpperCase(), style: "h2", margin: [0, 16, 0, 6] };
}

function collectAnalyses(
  project: Project,
  nodeLabel: (id: string) => string,
): { scopeLabel: string; result: AgentResult }[] {
  const out: { scopeLabel: string; result: AgentResult; order: number }[] = [];
  for (const [key, result] of Object.entries(project.analyses)) {
    const scope = key.split(":")[0];
    const scopeLabel = scope === "__global__" ? "System-wide" : nodeLabel(scope);
    const order = AGENT_ORDER.indexOf(result.agent);
    out.push({
      scopeLabel,
      result,
      order: (scope === "__global__" ? 0 : 100) + (order < 0 ? 50 : order),
    });
  }
  out.sort((a, b) => a.order - b.order);
  return out.map(({ scopeLabel, result }) => ({ scopeLabel, result }));
}
/* eslint-enable @typescript-eslint/no-explicit-any */

function fileSlug(s: string): string {
  return (
    s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "systemforge"
  );
}
