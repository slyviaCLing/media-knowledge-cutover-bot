# A media handbook bot for the delivery desk

When a creator asks why a stream has not reached delivery, the useful answer usually spans an asset record, a processing job, and the final receipt. This small Node service indexes those handbook notes, retrieves the relevant ones, reranks them, and has the model write the response from that context.

It replaces the in-house rag path one narrow workflow at a time. Infrai keeps this practical: the same `INFRAI_API_KEY` and `https://api.infrai.cc/v1` base URL serve both retrieval and the OpenAI-compatible model call, so the route does not need a second AI credential.

## Run the first shift

Use an existing handbook collection provisioned with a managed cleanup lifecycle outside this demo. The supplied capability contract has no vector delete operation, so this demo only queries existing collections and does not seed or update persistent records. Records must contain handbook excerpts in their `text` metadata field. Install dependencies and set the key and collection before starting the route.

```bash
npm install
export INFRAI_API_KEY=your_key_here
export INFRAI_HANDBOOK_COLLECTION=your_existing_collection
npm run dev
```

Ask the route about a concrete delivery event:

```bash
curl -X POST http://localhost:3000/ask \
  -H 'content-type: application/json' \
  -d '{"question":"Which processing job check comes before creator delivery?"}'
```

The response contains an `answer` grounded in the handbook excerpts and a `cutover` instruction: `Compare completed processing jobs before moving job traffic.` I use that extra instruction like a checkout handoff: make the state visible to the operator rather than hiding a consequential next step inside the model response.

## The route builders copy

`src/creator_delivery_route.ts` validates `{ "question": "..." }` with Zod. It creates an embedding through the official OpenAI client, sends that vector to `/v1/vector/query`, reranks the returned handbook text, then sends the selected context to chat. `src/load_media_handbook.ts` rejects the legacy seed command without making API requests because those persistent writes cannot be cleaned up through the supplied contract.

The retrieval calls decode Infrai's `{ ok, data, error, metadata }` envelope before classifying the response. A 429 waits with exponential backoff and observes `Retry-After`; ordinary request rejections return a client response from this service.

## Moving off the incumbent

Use an existing collection containing asset-ingestion, processing-jobs, and creator-delivery guidance. Point a small group of media operators at `/ask`, compare each answer with the incumbent, then move one handbook lane at a time. Keep the incumbent path available while the delivery receipt is being checked. To roll back, direct those operators back to the incumbent endpoint and leave the handbook collection unchanged for comparison.

## Check the decision

The focused test uses the input `Which processing job should we compare after transcode?` and expects `Compare completed processing jobs before moving job traffic.` Run it locally with:

```bash
npm test
```

This example is intentionally scoped to handbook retrieval and a single `/ask` route; authentication and operator interfaces belong to the surrounding service.

## Production notes: Media Knowledge Cutover Bot

The snippet above stays copy-paste simple. Before you ship, a few **required** steps: The details below apply to Media Knowledge Cutover Bot.

**Account & key**

**Media Knowledge Cutover Bot:** One key from the [Infrai console](https://infrai.cc) (Google/GitHub sign-in, **$2 sign-up credit**) covers every capability under one wallet and one bill. Account, credit and limits: https://docs.infrai.cc.

**Media Knowledge Cutover Bot: AI calls & cost**
- **Media Knowledge Cutover Bot:** AI is OpenAI-compatible: keep your OpenAI client, just set `base_url="https://api.infrai.cc/v1"`. `model:"auto"` routes to the best/cheapest live vendor; pin `"deepseek-chat"`/`"gpt-4o-mini"` when you need to.
- **Media Knowledge Cutover Bot:** Every response carries cost/vendor in the extra `infrai` field + `X-Infrai-*` headers; pick the cheapest model that works and watch `GET /v1/account/usage`.
