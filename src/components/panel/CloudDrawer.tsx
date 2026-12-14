"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useWorkspace } from "@/lib/store";
import {
  formatPkr,
  formatUsd,
  PROVIDER_LABELS,
  PROVIDERS,
} from "@/lib/cloud";
import { toDockerCompose, toTerraformAws } from "@/lib/iac";
import type { Architecture, CloudPlan, CloudProvider } from "@/lib/types";

type Tab = "plan" | "iac";

export function CloudDrawer() {
  const project = useWorkspace((s) => s.project);
  const open = useWorkspace((s) => s.cloudOpen);
  const pending = useWorkspace((s) => s.cloudPending);
  const error = useWorkspace((s) => s.cloudError);
  const close = useWorkspace((s) => s.closeCloud);
  const runCloud = useWorkspace((s) => s.runCloud);
  const [tab, setTab] = useState<Tab>("plan");

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  const plan = project?.cloudPlan;

  return (
    <AnimatePresence>
      {open && project && (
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
            className="absolute top-0 right-0 z-30 flex h-full w-[580px] max-w-[94vw] flex-col border-l border-edge bg-panel"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-edge px-5 py-4">
              <div className="min-w-0">
                <div className="mono text-[11px] tracking-widest text-accent uppercase">
                  Cloud Deployment
                </div>
                <div className="mono mt-0.5 truncate text-[11px] text-muted">
                  AWS · Azure · Google Cloud — services, costs &amp; IaC
                </div>
              </div>
              <button
                onClick={close}
                aria-label="Close cloud deployment"
                className="mono flex h-8 w-8 shrink-0 items-center justify-center border border-edge text-muted transition-colors hover:border-edge-strong hover:text-fg"
              >
                ✕
              </button>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-edge px-5">
              {(
                [
                  ["plan", "Deployment Plan"],
                  ["iac", "Infrastructure as Code"],
                ] as [Tab, string][]
              ).map(([t, label]) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={[
                    "mono -mb-px border-b-2 px-3 py-2.5 text-[11px] transition-colors",
                    tab === t
                      ? "border-accent text-fg"
                      : "border-transparent text-muted hover:text-fg",
                  ].join(" ")}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-5 py-5">
              {tab === "iac" ? (
                <IacView architecture={project.architecture} plan={plan} />
              ) : pending ? (
                <Loading />
              ) : error ? (
                <ErrorState message={error} onRetry={() => runCloud(true)} />
              ) : plan ? (
                <PlanView plan={plan} onRerun={() => runCloud(true)} />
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

// ------------------------------------------------------------------ plan

function PlanView({ plan, onRerun }: { plan: CloudPlan; onRerun: () => void }) {
  const [provider, setProvider] = useState<CloudProvider>(plan.recommendedProvider);
  const max = Math.max(1, ...PROVIDERS.map((p) => plan.totals[p]));

  return (
    <motion.div
      initial="hidden"
      animate="show"
      variants={{ show: { transition: { staggerChildren: 0.07 } } }}
      className="space-y-6"
    >
      <motion.div variants={fadeUp}>
        <p className="text-sm leading-relaxed text-fg">{plan.summary}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Badge label="Model" value={`${plan.deploymentModel} cloud`} />
          <Badge label="Best fit" value={PROVIDER_LABELS[plan.recommendedProvider]} accent />
          {plan.region && <Badge label="Region" value={plan.region} />}
        </div>
        <div className="mt-3 space-y-1.5 text-[12px] leading-relaxed text-muted">
          {plan.providerRationale && <p>{plan.providerRationale}</p>}
          {plan.deploymentRationale && <p>{plan.deploymentRationale}</p>}
          {plan.regionRationale && <p>{plan.regionRationale}</p>}
        </div>
      </motion.div>

      {/* Cost comparison */}
      <motion.div variants={fadeUp}>
        <Heading>Monthly Cost Comparison (MVP scale)</Heading>
        <div className="space-y-2.5">
          {PROVIDERS.map((p) => (
            <div key={p}>
              <div className="mono mb-1 flex items-baseline justify-between text-[11px]">
                <span className={p === plan.recommendedProvider ? "text-fg" : "text-muted"}>
                  {PROVIDER_LABELS[p]}
                  {p === plan.recommendedProvider && <span className="ml-1.5 text-accent">★</span>}
                </span>
                <span className="text-fg">
                  {formatUsd(plan.totals[p])}
                  <span className="ml-2 text-muted">≈ {formatPkr(plan.totals[p])}</span>
                </span>
              </div>
              <div className="h-1.5 w-full bg-edge">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${(plan.totals[p] / max) * 100}%` }}
                  transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                  className="h-full"
                  style={{
                    background:
                      p === plan.recommendedProvider ? "var(--accent)" : "var(--edge-strong)",
                  }}
                />
              </div>
            </div>
          ))}
        </div>
        <p className="mono mt-2 text-[10px] text-muted/70">
          AI estimates in USD for ~1,000 monthly users; PKR at an approximate rate.
        </p>
      </motion.div>

      {/* Service mapping */}
      <motion.div variants={fadeUp}>
        <div className="mb-2 flex items-center justify-between">
          <Heading inline>Service Mapping</Heading>
          <div className="flex border border-edge">
            {PROVIDERS.map((p) => (
              <button
                key={p}
                onClick={() => setProvider(p)}
                className={[
                  "mono px-2.5 py-1 text-[10px] transition-colors",
                  provider === p ? "bg-accent-dim text-fg" : "text-muted hover:text-fg",
                ].join(" ")}
              >
                {PROVIDER_LABELS[p]}
              </button>
            ))}
          </div>
        </div>
        <div className="divide-y divide-edge border border-edge">
          {plan.mappings.map((m) => (
            <div key={m.nodeId} className="flex items-start gap-3 bg-bg px-3 py-2.5">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="truncate text-[13px] font-semibold text-fg">{m.nodeLabel}</span>
                  <span className="mono shrink-0 border border-edge px-1.5 py-0.5 text-[9px] tracking-wide text-muted">
                    {m.serviceModel}
                  </span>
                </div>
                <div className="mono mt-0.5 text-[12px] text-accent">{m[provider]}</div>
                {m.note && <div className="mt-0.5 text-[11px] text-muted">{m.note}</div>}
              </div>
              <div className="mono shrink-0 text-right text-[12px] text-fg">
                {m.monthlyUsd[provider] === 0 ? "Free tier" : `${formatUsd(m.monthlyUsd[provider])}/mo`}
              </div>
            </div>
          ))}
        </div>
      </motion.div>

      <motion.div variants={fadeUp} className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <ListBlock title="Scaling Strategy" items={plan.scalingStrategy} />
        <ListBlock title="Security Practices" items={plan.securityPractices} />
      </motion.div>

      {(plan.sharedResponsibility.provider.length > 0 ||
        plan.sharedResponsibility.customer.length > 0) && (
        <motion.div variants={fadeUp} className="border border-accent/50 bg-accent-dim p-4">
          <div className="mono mb-3 text-[11px] tracking-widest text-accent uppercase">
            Shared Responsibility Model
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <ListBlock title="Cloud provider secures" items={plan.sharedResponsibility.provider} />
            <ListBlock title="Your team secures" items={plan.sharedResponsibility.customer} />
          </div>
        </motion.div>
      )}

      <motion.button
        variants={fadeUp}
        onClick={onRerun}
        whileTap={{ scale: 0.98 }}
        className="mono w-full border border-edge px-3 py-2 text-[11px] text-muted transition-colors hover:border-accent hover:text-fg"
      >
        ↻ Re-run cloud plan
      </motion.button>
    </motion.div>
  );
}

// ------------------------------------------------------------------- IaC

type IacKind = "compose" | "terraform";

function IacView({ architecture, plan }: { architecture: Architecture; plan?: CloudPlan }) {
  const [kind, setKind] = useState<IacKind>("terraform");
  const [copied, setCopied] = useState(false);

  const region = plan?.region.match(/\b[a-z]{2}-[a-z]+-\d\b/)?.[0];
  const files = useMemo(
    () => ({
      compose: { name: "docker-compose.yml", text: toDockerCompose(architecture) },
      terraform: { name: "main.tf", text: toTerraformAws(architecture, region) },
    }),
    [architecture, region],
  );
  const file = files[kind];

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(file.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard unavailable */
    }
  };

  const download = () => {
    const url = URL.createObjectURL(new Blob([file.text], { type: "text/plain" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <p className="text-[13px] leading-relaxed text-muted">
        Starter infrastructure generated from your architecture.{" "}
        <span className="text-fg">Terraform</span> provisions it on AWS using managed
        services; <span className="text-fg">Docker Compose</span> runs every component
        locally as containers. Treat both as scaffolds to edit.
      </p>
      <div className="flex items-center justify-between gap-2">
        <div className="flex border border-edge">
          {(
            [
              ["terraform", "Terraform (AWS)"],
              ["compose", "Docker Compose"],
            ] as [IacKind, string][]
          ).map(([k, label]) => (
            <button
              key={k}
              onClick={() => setKind(k)}
              className={[
                "mono px-3 py-1.5 text-[11px] transition-colors",
                kind === k ? "bg-accent-dim text-fg" : "text-muted hover:text-fg",
              ].join(" ")}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <button
            onClick={copy}
            className="mono border border-edge px-3 py-1.5 text-[11px] text-muted transition-colors hover:border-accent hover:text-fg"
          >
            {copied ? "✓ Copied" : "Copy"}
          </button>
          <button
            onClick={download}
            className="mono border border-edge px-3 py-1.5 text-[11px] text-muted transition-colors hover:border-accent hover:text-fg"
          >
            ⤓ {file.name}
          </button>
        </div>
      </div>
      <pre className="mono max-h-[60vh] overflow-auto border border-edge bg-bg p-3 text-[11px] leading-relaxed text-fg">
        {file.text}
      </pre>
    </div>
  );
}

// --------------------------------------------------------------- helpers

const fadeUp = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] } },
} as const;

function Heading({ children, inline }: { children: React.ReactNode; inline?: boolean }) {
  return (
    <div
      className={[
        "mono text-[11px] tracking-widest text-accent uppercase",
        inline ? "" : "mb-2",
      ].join(" ")}
    >
      {children}
    </div>
  );
}

function Badge({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <span
      className={[
        "mono inline-flex items-center gap-1.5 border px-2 py-1 text-[11px]",
        accent ? "border-accent/60 text-fg" : "border-edge text-fg",
      ].join(" ")}
    >
      <span className="text-muted">{label}</span>
      {value}
    </span>
  );
}

function ListBlock({ title, items }: { title: string; items: string[] }) {
  if (!items?.length) return null;
  return (
    <div>
      <div className="mono mb-1.5 text-[10px] tracking-widest text-muted uppercase">{title}</div>
      <ul className="space-y-1.5">
        {items.map((it, i) => (
          <li key={i} className="flex gap-2 text-[12px] leading-relaxed text-fg">
            <span className="text-accent">→</span>
            <span>{it}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Loading() {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-20 text-center">
      <span className="inline-block h-6 w-6 animate-spin border-2 border-accent border-t-transparent" />
      <div className="mono text-xs text-muted">
        Mapping your system onto AWS, Azure &amp; Google Cloud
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

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-16 text-center">
      <div className="mono text-xs text-red-400">{message}</div>
      <button
        onClick={onRetry}
        className="mono border border-edge px-4 py-2 text-xs text-fg transition-colors hover:border-accent"
      >
        Retry
      </button>
      <p className="mono max-w-xs text-[10px] text-muted/70">
        The Infrastructure as Code tab still works without AI.
      </p>
    </div>
  );
}
