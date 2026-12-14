import Groq from "groq-sdk";

// Override with the GROQ_MODEL env var if Groq retires this model
// (list the models your key can use: GET https://api.groq.com/openai/v1/models).
export const GROQ_MODEL = process.env.GROQ_MODEL || "openai/gpt-oss-120b";

let client: Groq | null = null;

export function getGroq(): Groq | null {
  const key = process.env.GROQ_API_KEY;
  if (!key) return null;
  if (!client) client = new Groq({ apiKey: key });
  return client;
}

export function hasGroq(): boolean {
  return Boolean(process.env.GROQ_API_KEY);
}

/**
 * Calls Groq in JSON mode and returns parsed JSON of type T.
 * Throws on missing key, network error, or unparseable output — callers
 * decide whether to fall back to mock data.
 */
export async function groqJSON<T>(
  system: string,
  user: string,
  opts: { temperature?: number; maxTokens?: number } = {},
): Promise<T> {
  const groq = getGroq();
  if (!groq) throw new Error("GROQ_API_KEY not set");

  const completion = await groq.chat.completions.create({
    model: GROQ_MODEL,
    temperature: opts.temperature ?? 0.4,
    // gpt-oss models reason before answering; reasoning tokens count toward
    // the limit, so keep effort low and leave headroom for the JSON itself.
    ...(GROQ_MODEL.startsWith("openai/gpt-oss") ? { reasoning_effort: "low" as const } : {}),
    max_tokens: (opts.maxTokens ?? 2048) + 2048,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
  });

  const raw = completion.choices[0]?.message?.content ?? "";
  return parseJSON<T>(raw);
}

export interface AiErrorInfo {
  message: string;
  status: number;
  rateLimited: boolean;
}

/** Map any AI failure to a user-facing message + HTTP status. */
export function describeAiError(err: unknown): AiErrorInfo {
  if (!hasGroq()) {
    return {
      message:
        "AI is not configured. Add a GROQ_API_KEY to .env.local to enable generation and analysis.",
      status: 503,
      rateLimited: false,
    };
  }
  const e = err as { status?: number; message?: string };
  const status = e?.status ?? 0;
  const raw = (e?.message ?? "").toString();
  if (status === 429 || /rate.?limit|tokens per day|\bTPD\b|quota/i.test(raw)) {
    return {
      message:
        "Groq API limit reached. The free tier allows 100k tokens/day — please try again after the daily reset, or upgrade your Groq plan.",
      status: 429,
      rateLimited: true,
    };
  }
  return {
    message: "The AI request failed. Please try again in a moment.",
    status: 502,
    rateLimited: false,
  };
}

/** Defensive JSON parse: strips code fences and grabs the outermost object. */
export function parseJSON<T>(raw: string): T {
  let text = raw.trim();
  // Strip markdown fences if the model added them despite JSON mode.
  text = text.replace(/^```(?:json)?/i, "").replace(/```$/i, "").trim();
  try {
    return JSON.parse(text) as T;
  } catch {
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start !== -1 && end !== -1 && end > start) {
      return JSON.parse(text.slice(start, end + 1)) as T;
    }
    throw new Error("Model did not return valid JSON");
  }
}
