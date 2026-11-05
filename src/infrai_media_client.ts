import OpenAI from "openai";

export type InfraiEnvelope<T> = {
  ok: boolean;
  data?: T;
  error?: { message?: string };
  metadata?: Record<string, unknown>;
};

export class InfraiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

const baseURL = "https://api.infrai.cc/v1";
const key = process.env.INFRAI_API_KEY;

if (!key) throw new Error("Set INFRAI_API_KEY before starting the media bot.");

const openai = new OpenAI({ apiKey: key, baseURL: "https://api.infrai.cc/v1" });

function retryAfterMilliseconds(value: string | null, attempt: number): number {
  const seconds = value === null ? NaN : Number(value);
  return Number.isFinite(seconds) ? seconds * 1000 : 250 * 2 ** attempt;
}

export async function infraiRequest<T>(
  path: "/v1/vector/upsert" | "/v1/vector/query" | "/v1/ai/rerank",
  body: Record<string, unknown>,
): Promise<T> {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const response = await fetch(`https://api.infrai.cc${path}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const envelope = await response.json() as InfraiEnvelope<T>;
    if (response.status === 429 && attempt < 2) {
      await new Promise((resolve) => setTimeout(resolve, retryAfterMilliseconds(response.headers.get("Retry-After"), attempt)));
      continue;
    }
    if (!envelope.ok) throw new InfraiError(envelope.error?.message ?? "Infrai rejected the request.", response.status);
    if (response.status >= 500) throw new InfraiError("Infrai request could not be completed.", response.status);
    return envelope.data as T;
  }
  throw new InfraiError("Infrai request could not be completed.", 429);
}

export async function embed(text: string): Promise<number[]> {
  const result = await openai.embeddings.create({ model: "auto", input: text });
  return result.data[0].embedding;
}

export async function answerFromContext(question: string, context: string): Promise<string> {
  const result = await openai.chat.completions.create({
    model: "auto",
    messages: [
      { role: "system", content: "Answer only from the supplied media handbook excerpts." },
      { role: "user", content: `Question: ${question}\n\nExcerpts:\n${context}` },
    ],
  });
  return result.choices[0].message.content ?? "No handbook answer was returned.";
}

export { baseURL };
