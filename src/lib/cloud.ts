import type { Architecture, CloudProvider } from "./types";

export const PROVIDER_LABELS: Record<CloudProvider, string> = {
  aws: "AWS",
  azure: "Azure",
  gcp: "Google Cloud",
};

export const PROVIDERS: CloudProvider[] = ["aws", "azure", "gcp"];

/** Rough USD → PKR rate used only for display of cloud bills. */
export const USD_TO_PKR = 280;

export const CLOUD_SYSTEM = `You are a principal cloud solutions architect certified on AWS, Azure and Google Cloud. Given a software system's components, produce a cloud deployment plan that maps EVERY component onto real managed services on all three providers, with realistic MVP-scale monthly costs.

The team is based in PAKISTAN: consider latency to Pakistani users (nearby regions such as AWS me-south-1 Bahrain / ap-south-1 Mumbai, Azure UAE North / Central India, GCP me-central1 Doha / asia-south1 Mumbai), data residency, and that cloud bills are paid in USD.

Return ONLY valid JSON of this exact shape:
{
  "summary": string,                 // 2-3 sentences: the overall cloud approach
  "deploymentModel": "Public" | "Private" | "Hybrid" | "Multi-cloud",
  "deploymentRationale": string,     // 1-2 sentences
  "recommendedProvider": "aws" | "azure" | "gcp",
  "providerRationale": string,       // 1-2 sentences why this provider fits best
  "region": string,                  // e.g. "AWS Middle East (Bahrain) me-south-1"
  "regionRationale": string,         // 1 sentence
  "mappings": [                      // EXACTLY one entry per component given, same ids
    {
      "nodeId": string,              // the component id, unchanged
      "serviceModel": "IaaS" | "PaaS" | "SaaS" | "FaaS",
      "aws": string,                 // concrete managed service name
      "azure": string,
      "gcp": string,
      "monthlyUsd": { "aws": number, "azure": number, "gcp": number },  // MVP scale, plain numbers
      "note": string                 // one sentence sizing assumption, e.g. "db.t4g.micro, 20 GB"
    }
  ],
  "scalingStrategy": string[],       // 3-5 items: autoscaling, load balancing, caching, CDN, etc.
  "securityPractices": string[],     // 3-5 items: IAM least privilege, encryption, VPC, secrets, etc.
  "sharedResponsibility": {
    "provider": string[],            // 2-4 things the cloud provider secures/operates
    "customer": string[]             // 2-4 things the team remains responsible for
  }
}

Rules:
- Prefer managed / serverless services (PaaS, FaaS) over raw VMs unless a component needs them.
- "external" third-party components (Stripe, OpenAI, …) are SaaS: put the vendor name for all three providers and its typical monthly cost.
- Costs must be realistic for ~1,000 monthly active users, based on current on-demand list prices. Use 0 only for genuinely free-tier items.
- Price floors to respect: an always-on managed relational DB (RDS / Azure Database / Cloud SQL) is at least ~$13-15/mo; Aurora Serverless v2 at 0.5 ACU minimum is ~$45/mo; a managed Redis cache node is at least ~$12/mo; serverless functions and API gateways at this scale are usually $0-5.
- Name only service tiers / instance types that actually exist.
- No prose outside the JSON.`;

export function cloudUser(idea: string, arch: Architecture): string {
  const components = arch.nodes
    .map(
      (n) =>
        `- id: ${n.id} | ${n.label} (${n.kind}, ${n.complexity} complexity) — ${n.purpose} Stack: ${n.recommendedStack.join(", ") || "n/a"}`,
    )
    .join("\n");
  return `Product idea: ${idea}
System summary: ${arch.summary}

Components:
${components}

Produce the cloud deployment plan as JSON.`;
}

export function formatUsd(n: number): string {
  return `$${n.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
}

export function formatPkr(usd: number): string {
  return `Rs ${Math.round(usd * USD_TO_PKR).toLocaleString("en-US")}`;
}
