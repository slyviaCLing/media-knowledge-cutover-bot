import { createServer } from "node:http";
import { z } from "zod";
import { answerFromContext, embed, InfraiError, infraiRequest } from "./infrai_media_client.ts";
import { cutoverAdvice } from "./cutover_decision.ts";

const requestBody = z.object({ question: z.string().min(1).max(500) });
const collection = process.env.INFRAI_HANDBOOK_COLLECTION;
if (!collection?.trim()) {
  throw new Error("Set INFRAI_HANDBOOK_COLLECTION to an existing handbook collection; this demo does not create persistent resources.");
}

type QueryResult = { matches?: Array<{ metadata?: { text?: string } }> };
type RerankResult = { results?: Array<{ index: number }> };

async function readJson(request: import("node:http").IncomingMessage): Promise<unknown> {
  let body = "";
  for await (const chunk of request) body += chunk;
  return JSON.parse(body);
}

async function respond(question: string) {
  const embedding = await embed(question);
  const query = await infraiRequest<QueryResult>("/v1/vector/query", {
    collection,
    embedding,
    top_k: 5,
    include_metadata: true,
  });
  const candidates = (query.matches ?? []).map((match) => match.metadata?.text ?? "").filter(Boolean);
  const reranked = await infraiRequest<RerankResult>("/v1/ai/rerank", {
    query: question,
    candidates,
    top_k: 3,
    model: "auto",
  });
  const context = (reranked.results ?? []).map((item) => candidates[item.index]).filter(Boolean).join("\n");
  return { answer: await answerFromContext(question, context), cutover: cutoverAdvice(question) };
}

const server = createServer(async (request, response) => {
  if (request.method !== "POST" || request.url !== "/ask") {
    response.writeHead(404, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ error: "Use POST /ask." }));
    return;
  }
  try {
    const input = requestBody.parse(await readJson(request));
    response.writeHead(200, { "Content-Type": "application/json" });
    response.end(JSON.stringify(await respond(input.question)));
  } catch (error) {
    const status = error instanceof InfraiError && error.status >= 400 && error.status < 500 ? error.status : 400;
    response.writeHead(status, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ error: error instanceof Error ? error.message : "Request rejected." }));
  }
});

server.listen(3000, () => console.log("Media handbook bot listening on http://localhost:3000."));
