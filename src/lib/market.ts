import type { MarketAnalysis } from "./types";

export const MARKET_SYSTEM = `You are a principal market & competition analyst for the PAKISTANI market. Given a software product idea, produce a focused competitive analysis: who the founder will be up against, and where the opening is.

Tailor everything to PAKISTAN: name REAL competitors operating in or serving Pakistan (local startups, global platforms with a local presence, and indirect/informal alternatives like Facebook/WhatsApp groups). Reason about local realities — payment rails (JazzCash, Easypaisa, Raast), low card penetration, price sensitivity, trust, and a young smartphone-first population. Use Pakistani Rupees (Rs) for any figures.

Return ONLY valid JSON of this exact shape:
{
  "overview": string,            // 2-3 sentences on the market landscape
  "marketSize": string,          // short phrase, e.g. "Large, fast-growing, smartphone-first"
  "competitors": [               // 3-5 entries, mix of local / global / indirect
    {
      "name": string,
      "category": string,        // SHORT tag: "Local", "Global", or "Indirect"
      "description": string,     // one sentence on what they do
      "strengths": string[],     // 2-3 concrete strengths
      "weaknesses": string[]     // 2-3 concrete weaknesses / gaps this product can exploit
    }
  ],
  "gap": string,                 // 2-3 sentences: the specific opening for this product
  "differentiation": string[],   // 3-4 concrete ways THIS product can stand out
  "threatLevel": "Low" | "Moderate" | "High",
  "threatRationale": string      // 1-2 sentences explaining the threat level
}

Be specific and realistic. Name real companies. No prose outside the JSON.`;

export function marketUser(idea: string, summary: string): string {
  return `Product idea: ${idea}
System summary: ${summary}

Analyze the competition this product would face in Pakistan, and where it can win. Return JSON only.`;
}

export function mockMarketAnalysis(): MarketAnalysis {
  return {
    overview:
      "Pakistan's digital services market is young, mobile-first, and growing fast, but trust and payments remain friction points. Most activity in this space happens informally on social platforms, leaving room for a focused, trustworthy product.",
    marketSize: "Large & fast-growing, smartphone-first",
    competitors: [
      {
        name: "Fiverr / Upwork",
        category: "Global",
        description:
          "Global freelancing platforms widely used by Pakistani freelancers.",
        strengths: [
          "Huge existing user base and brand trust",
          "Mature payments and dispute systems",
        ],
        weaknesses: [
          "Not localized — no JazzCash/Easypaisa, USD payouts are painful",
          "Not student- or Pakistan-focused; high competition for newcomers",
        ],
      },
      {
        name: "Rozee.pk",
        category: "Local",
        description: "Pakistan's largest job portal.",
        strengths: [
          "Strong local brand and employer relationships",
          "Established trust in the Pakistani market",
        ],
        weaknesses: [
          "Built for full-time jobs, not freelance gigs",
          "No AI matching or student focus",
        ],
      },
      {
        name: "Facebook / WhatsApp groups",
        category: "Indirect",
        description:
          "Where most informal student gig-matching happens today.",
        strengths: [
          "Zero friction, already where users are",
          "Free and familiar",
        ],
        weaknesses: [
          "No trust layer, payments, or accountability",
          "Disorganized; gigs are hard to find and verify",
        ],
      },
    ],
    gap: "There is no trustworthy, Pakistan-native platform that pairs students with freelance work, handles local payments, and uses AI to match the right person to the right gig. The informal channels prove the demand but solve none of the trust or payment problems.",
    differentiation: [
      "Local payment rails (JazzCash, Easypaisa, Raast) from day one",
      "Student-first niche instead of a broad marketplace",
      "AI matching as the core experience, not an add-on",
      "A built-in trust layer: verification, reviews, and escrow",
    ],
    threatLevel: "Moderate",
    threatRationale:
      "Global incumbents are strong but poorly localized, and local players don't serve this niche — the main risk is the informal free alternatives and the cold-start problem of a two-sided marketplace.",
  };
}
