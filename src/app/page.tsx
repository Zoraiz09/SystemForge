"use client";

import Link from "next/link";
import { motion, type Variants } from "framer-motion";
import { AuthButton } from "@/components/AuthButton";

// Shared reveal-on-scroll choreography.
const reveal: Variants = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } },
};

const stagger: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } },
};

const item: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] } },
};

const viewport = { once: true, margin: "-80px" } as const;

// The headline feature: what the Cloud Deployment Plan gives you.
const CLOUD_POINTS = [
  {
    icon: "⇄",
    title: "AWS · Azure · Google Cloud",
    body: "Every component mapped to a real managed service on all three providers, tagged IaaS, PaaS, SaaS or FaaS.",
  },
  {
    icon: "$",
    title: "Cost comparison",
    body: "Monthly cost per component and per provider, in USD and PKR, so you can pick the cheapest cloud that fits.",
  },
  {
    icon: "⌖",
    title: "Provider, region & model",
    body: "A recommended provider, a region close to Pakistan, and a public, private, hybrid or multi-cloud deployment model.",
  },
  {
    icon: "{ }",
    title: "Infrastructure as Code",
    body: "Download a Terraform main.tf for AWS and a docker-compose.yml that runs the whole system in containers.",
  },
  {
    icon: "↗",
    title: "Scaling & security",
    body: "Auto-scaling, caching and CDN strategy, security practices, and the shared responsibility model.",
  },
  {
    icon: "☁",
    title: "Saved to your account",
    body: "Plans auto-save to the cloud and export to a PDF report with a shareable link.",
  },
];

const FEATURES = [
  {
    tag: "01",
    title: "AI Architect",
    body: "Describe your idea in one line. A principal-architect agent designs a complete, production-sane system — services, gateways, databases, and the connections between them.",
  },
  {
    tag: "02",
    title: "Interactive Canvas",
    body: "Your architecture becomes a living map, not a wall of text. Pan, zoom, and click any node to inspect its purpose, complexity, recommended stack, and dependencies.",
  },
  {
    tag: "03",
    title: "On-Demand Intelligence",
    body: "Click a component and summon a specialist — Cost, Risk, Scaling, Roadmap, API, Database, or Startup — only when you actually want it.",
  },
  {
    tag: "04",
    title: "Localized for Pakistan",
    body: "Cost and market analysis are tailored to Pakistan — figures in PKR, local salary rates, JazzCash / Easypaisa / Raast rails, and nearby cloud regions.",
  },
];

const AGENTS = [
  "Cost Analyst",
  "CTO / Risk",
  "DevOps / Scaling",
  "Product Roadmap",
  "API Designer",
  "DB Architect",
  "Startup Advisor",
];

const STEPS = [
  { n: "1", t: "Describe", d: "Type the software you want to build." },
  { n: "2", t: "Design", d: "Get an interactive system architecture in seconds." },
  { n: "3", t: "Deploy-plan", d: "Get the cloud services, costs and Terraform to ship it." },
];

export default function HomePage() {
  return (
    <main className="relative min-h-screen overflow-x-hidden">
      {/* Top bar */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-edge bg-bg/80 px-6 py-3 backdrop-blur">
        <div className="mono flex items-center gap-2 text-xs tracking-[0.25em] text-fg uppercase">
          <span className="inline-block h-2 w-2 bg-accent" />
          SystemForge
        </div>
        <nav className="flex items-center gap-2">
          <AuthButton />
          <Link
            href="/create"
            className="mono bg-accent px-3 py-1.5 text-[11px] font-medium text-bg transition-opacity hover:opacity-90"
          >
            Start Building
          </Link>
        </nav>
      </header>

      {/* Hero */}
      <section className="relative px-6 pt-24 pb-20">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.16]"
          style={{
            backgroundImage:
              "linear-gradient(var(--edge) 1px, transparent 1px), linear-gradient(90deg, var(--edge) 1px, transparent 1px)",
            backgroundSize: "44px 44px",
            maskImage:
              "radial-gradient(ellipse at 50% 0%, black, transparent 75%)",
          }}
        />
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="relative z-10 mx-auto max-w-3xl text-center"
        >
          <div className="mono mb-5 inline-block border border-edge px-3 py-1 text-[11px] tracking-widest text-muted uppercase">
            AI Cloud Architecture &amp; Deployment Planner
          </div>
          <h1 className="text-balance text-4xl font-semibold tracking-tight text-fg sm:text-6xl">
            From idea to a{" "}
            <span className="text-accent">cloud-ready blueprint</span>.
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-muted">
            Describe your software in one sentence. SystemForge designs its
            architecture, maps every component to AWS, Azure and Google Cloud,
            compares what each will cost, and hands you the Terraform to deploy it.
          </p>
          <div className="mt-9 flex items-center justify-center gap-3">
            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
              <Link
                href="/create"
                className="group inline-flex items-center gap-1.5 bg-accent px-6 py-3 text-sm font-medium text-bg transition-opacity hover:opacity-90"
              >
                Plan my cloud deployment
                <span className="transition-transform duration-200 group-hover:translate-x-1">
                  →
                </span>
              </Link>
            </motion.div>
          </div>
        </motion.div>
      </section>

      {/* Headline feature: Cloud Deployment Plan */}
      <section className="border-t border-edge px-6 py-16">
        <div className="mx-auto max-w-5xl">
          <motion.div
            variants={reveal}
            initial="hidden"
            whileInView="show"
            viewport={viewport}
            className="mb-8"
          >
            <div className="mono mb-2 text-[11px] tracking-widest text-accent uppercase">
              ☁ Key Feature — Cloud Deployment Plan
            </div>
            <h2 className="text-2xl font-semibold text-fg sm:text-3xl">
              Know exactly how to run it on the cloud.
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
              Generated automatically for every architecture: the services to use,
              what they cost, where to host them, and the code to provision them.
            </p>
          </motion.div>
          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="show"
            viewport={viewport}
            className="grid gap-px border border-accent/40 bg-accent/20 sm:grid-cols-2 lg:grid-cols-3"
          >
            {CLOUD_POINTS.map((c) => (
              <motion.div
                key={c.title}
                variants={item}
                className="bg-panel p-6 transition-colors duration-200 hover:bg-panel-2"
              >
                <div className="mono mb-3 text-sm text-accent">{c.icon}</div>
                <h3 className="text-base font-semibold text-fg">{c.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{c.body}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section className="border-t border-edge px-6 py-16">
        <div className="mx-auto max-w-5xl">
          <motion.div
            variants={reveal}
            initial="hidden"
            whileInView="show"
            viewport={viewport}
            className="mono mb-8 text-[11px] tracking-widest text-muted uppercase"
          >
            Also included
          </motion.div>
          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="show"
            viewport={viewport}
            className="grid gap-px border border-edge bg-edge sm:grid-cols-2"
          >
            {FEATURES.map((f) => (
              <motion.div
                key={f.tag}
                variants={item}
                className="bg-panel p-7 transition-colors duration-200 hover:bg-panel-2"
              >
                <div className="mono mb-3 text-[11px] tracking-widest text-accent">
                  {f.tag}
                </div>
                <h3 className="text-lg font-semibold text-fg">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  {f.body}
                </p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Agent ecosystem */}
      <section className="border-t border-edge px-6 py-16">
        <motion.div
          variants={reveal}
          initial="hidden"
          whileInView="show"
          viewport={viewport}
          className="mx-auto max-w-5xl"
        >
          <div className="mono mb-2 text-[11px] tracking-widest text-muted uppercase">
            The Agent Ecosystem
          </div>
          <p className="mb-7 max-w-2xl text-sm leading-relaxed text-muted">
            One architect runs first. Every other specialist stays dormant until
            you summon it on a node — keeping the interface calm and the analysis
            sharp.
          </p>
          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="show"
            viewport={viewport}
            className="flex flex-wrap gap-2"
          >
            {AGENTS.map((a) => (
              <motion.span
                key={a}
                variants={item}
                className="mono border border-edge bg-panel px-3 py-2 text-xs text-fg transition-colors duration-200 hover:border-accent hover:text-accent"
              >
                {a}
              </motion.span>
            ))}
          </motion.div>
        </motion.div>
      </section>

      {/* Flagship interactive features */}
      <section className="border-t border-edge px-6 py-16">
        <div className="mx-auto max-w-5xl">
          <motion.div
            variants={reveal}
            initial="hidden"
            whileInView="show"
            viewport={viewport}
            className="mono mb-8 text-[11px] tracking-widest text-accent uppercase"
          >
            ◆ Flagship Features
          </motion.div>
          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="show"
            viewport={viewport}
            className="grid gap-px border border-edge bg-edge md:grid-cols-2"
          >
            <motion.div
              variants={item}
              className="bg-panel p-7 transition-colors duration-200 hover:bg-panel-2"
            >
              <div className="mono mb-3 flex items-center gap-2 text-accent">
                <span>⚖</span>
                <span className="text-[11px] tracking-widest uppercase">
                  Architecture Council
                </span>
              </div>
              <h3 className="text-lg font-semibold text-fg">
                Watch the specialists debate
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Put a decision — monolith vs microservices, SQL vs NoSQL — to a
                live multi-agent council. The CTO, Cost Analyst, DevOps Lead, and
                Product Manager argue it out, responding to each other, then a
                Chief Architect delivers a verdict with tradeoffs.
              </p>
            </motion.div>
            <motion.div
              variants={item}
              className="bg-panel p-7 transition-colors duration-200 hover:bg-panel-2"
            >
              <div className="mono mb-3 flex items-center gap-2 text-accent">
                <span>◎</span>
                <span className="text-[11px] tracking-widest uppercase">
                  Market &amp; Competition
                </span>
              </div>
              <h3 className="text-lg font-semibold text-fg">
                Know who you&apos;re up against
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                A dedicated competitive analysis for the Pakistani market — real
                competitors broken down by strengths and weaknesses, the gap you
                can exploit, how to stand out, and a threat-level read on the
                landscape.
              </p>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* How it works */}
      <section className="border-t border-edge px-6 py-16">
        <div className="mx-auto max-w-5xl">
          <motion.div
            variants={reveal}
            initial="hidden"
            whileInView="show"
            viewport={viewport}
            className="mono mb-8 text-[11px] tracking-widest text-muted uppercase"
          >
            How it works
          </motion.div>
          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="show"
            viewport={viewport}
            className="grid gap-6 sm:grid-cols-3"
          >
            {STEPS.map((s) => (
              <motion.div
                key={s.n}
                variants={item}
                className="border-l-2 border-accent pl-4"
              >
                <div className="mono text-2xl font-semibold text-fg">{s.n}</div>
                <div className="mt-1 text-sm font-medium text-fg">{s.t}</div>
                <div className="mt-1 text-sm text-muted">{s.d}</div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* CTA */}
      <motion.section
        variants={reveal}
        initial="hidden"
        whileInView="show"
        viewport={viewport}
        className="border-t border-edge px-6 py-20 text-center"
      >
        <h2 className="text-2xl font-semibold text-fg sm:text-3xl">
          Ready to plan your cloud deployment?
        </h2>
        <motion.div
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          className="mt-7 inline-block"
        >
          <Link
            href="/create"
            className="group inline-flex items-center gap-1.5 bg-accent px-7 py-3 text-sm font-medium text-bg transition-opacity hover:opacity-90"
          >
            Start Building
            <span className="transition-transform duration-200 group-hover:translate-x-1">
              →
            </span>
          </Link>
        </motion.div>
      </motion.section>

      <footer className="border-t border-edge px-6 py-6 text-center">
        <span className="mono text-[11px] text-muted">
          SystemForge — From idea to a cloud-ready blueprint.
        </span>
      </footer>
    </main>
  );
}
