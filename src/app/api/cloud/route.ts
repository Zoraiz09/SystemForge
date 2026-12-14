import { NextResponse } from "next/server";
import { guardApi } from "@/lib/serverAuth";
import { CLOUD_SYSTEM, cloudUser, PROVIDERS } from "@/lib/cloud";
import { groqJSON, hasGroq, describeAiError } from "@/lib/groq";
import type {
  Architecture,
  CloudMapping,
  CloudPlan,
  CloudProvider,
  DeploymentModel,
  ProviderCosts,
  ServiceModel,
} from "@/lib/types";

const SERVICE_MODELS: ServiceModel[] = ["IaaS", "PaaS", "SaaS", "FaaS"];
const DEPLOYMENT_MODELS: DeploymentModel[] = [
  "Public",
  "Private",
  "Hybrid",
  "Multi-cloud",
];

export async function POST(req: Request) {
  const unauthorized = await guardApi(req, "cloud");
  if (unauthorized) return unauthorized;

  let idea = "";
  let architecture: Architecture | null = null;
  try {
    const body = await req.json();
    idea = (body?.idea ?? "").toString().trim();
    architecture = body?.architecture ?? null;
  } catch {
    /* ignore */
  }

  if (!idea || !architecture || !Array.isArray(architecture.nodes)) {
    return NextResponse.json(
      { error: "Missing idea or architecture" },
      { status: 400 },
    );
  }

  if (!hasGroq()) {
    const info = describeAiError(undefined);
    return NextResponse.json(
      { error: info.message, rateLimited: info.rateLimited },
      { status: info.status },
    );
  }

  try {
    const raw = await groqJSON<Partial<CloudPlan>>(
      CLOUD_SYSTEM,
      cloudUser(idea, architecture),
      { temperature: 0.3, maxTokens: 4096 },
    );
    return NextResponse.json({
      plan: normalize(raw, architecture),
      source: "groq",
    });
  } catch (err) {
    console.error("cloud plan failed:", err);
    const info = describeAiError(err);
    return NextResponse.json(
      { error: info.message, rateLimited: info.rateLimited },
      { status: info.status },
    );
  }
}

function normalize(raw: Partial<CloudPlan>, arch: Architecture): CloudPlan {
  const rawMappings = Array.isArray(raw?.mappings) ? raw.mappings : [];
  const byId = new Map(rawMappings.map((m) => [String(m?.nodeId), m]));

  // Exactly one mapping per architecture node, in canvas order.
  const mappings: CloudMapping[] = arch.nodes.map((n) => {
    const m = byId.get(n.id);
    return {
      nodeId: n.id,
      nodeLabel: n.label,
      serviceModel: SERVICE_MODELS.includes(m?.serviceModel as ServiceModel)
        ? (m!.serviceModel as ServiceModel)
        : n.kind === "external"
          ? "SaaS"
          : "PaaS",
      aws: str(m?.aws) || "—",
      azure: str(m?.azure) || "—",
      gcp: str(m?.gcp) || "—",
      monthlyUsd: costs(m?.monthlyUsd),
      note: str(m?.note),
    };
  });

  const totals: ProviderCosts = { aws: 0, azure: 0, gcp: 0 };
  for (const m of mappings) {
    for (const p of PROVIDERS) totals[p] += m.monthlyUsd[p];
  }

  const recommended = PROVIDERS.includes(raw?.recommendedProvider as CloudProvider)
    ? (raw!.recommendedProvider as CloudProvider)
    : cheapest(totals);

  return {
    summary: str(raw?.summary),
    deploymentModel: DEPLOYMENT_MODELS.includes(
      raw?.deploymentModel as DeploymentModel,
    )
      ? (raw!.deploymentModel as DeploymentModel)
      : "Public",
    deploymentRationale: str(raw?.deploymentRationale),
    recommendedProvider: recommended,
    providerRationale: str(raw?.providerRationale),
    region: str(raw?.region),
    regionRationale: str(raw?.regionRationale),
    mappings,
    totals,
    scalingStrategy: list(raw?.scalingStrategy),
    securityPractices: list(raw?.securityPractices),
    sharedResponsibility: {
      provider: list(raw?.sharedResponsibility?.provider),
      customer: list(raw?.sharedResponsibility?.customer),
    },
  };
}

function costs(v: unknown): ProviderCosts {
  const o = (v ?? {}) as Record<string, unknown>;
  const num = (x: unknown) => {
    const n = typeof x === "number" ? x : parseFloat(String(x ?? "").replace(/[^0-9.]/g, ""));
    return Number.isFinite(n) && n >= 0 ? Math.round(n) : 0;
  };
  return { aws: num(o.aws), azure: num(o.azure), gcp: num(o.gcp) };
}

function cheapest(t: ProviderCosts): CloudProvider {
  return PROVIDERS.reduce((a, b) => (t[b] < t[a] ? b : a));
}

function str(v: unknown): string {
  return v == null ? "" : String(v);
}

function list(v: unknown): string[] {
  return Array.isArray(v) ? v.map(String).slice(0, 6) : [];
}
