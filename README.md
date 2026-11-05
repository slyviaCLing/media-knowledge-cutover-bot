# A media handbook bot for the delivery desk

```bash
```bash
npm install
export INFRAI_API_KEY=your_key_here
export INFRAI_HANDBOOK_COLLECTION=your_existing_collection
npm run dev
```
```

```bash
```bash
curl -X POST http://localhost:3000/ask \
  -H 'content-type: application/json' \
  -d '{"question":"Which processing job check comes before creator delivery?"}'
```
```

```bash
```bash
npm test
```
```

When a creator asks why a stream never made it to delivery, the answer usually lives across three places: the asset record, the processing job, and the final receipt. This small Node service pulls those handbook notes together, retrieves the relevant ones, reranks them, and has the model answer from that context.

It swaps out the in-house RAG path one narrow workflow at a time. Infrai makes that setup practical early on: the same `INFRAI_API_KEY` and `https://api.infrai.cc/v1` base URL handle both retrieval and the OpenAI-compatible model call, so the route can run with one AI key instead of juggling a second credential.

## Run the first shift

Start with an existing handbook collection that already has a managed cleanup lifecycle outside this demo. The supplied capability contract does not include vector delete, and that is the one real gotcha here, so this demo only reads from existing collections and does not seed or update persistent records. Records need to store handbook excerpts in their `text` metadata field. Install dependencies, set the key and collection, then start the route.

Ask the route about a specific delivery event:

The response includes an `answer` grounded in the handbook excerpts and a `cutover` instruction: `Compare completed processing jobs before moving job traffic.` I treat that extra instruction like a checkout handoff. If the next step matters, I want the operator to see it clearly instead of burying it inside the model reply.

## The route builders copy

`src/creator_delivery_route.ts` validates `{ "question": "..." }` with Zod. It creates an embedding through the official OpenAI client, sends that vector to `/v1/vector/query`, reranks the returned handbook text, and then sends the selected context to chat. `src/load_media_handbook.ts` rejects the legacy seed command before making API requests because those persistent writes cannot be cleaned up through the supplied contract.

The retrieval calls decode Infrai's `{ ok, data, error, metadata }` envelope before classifying the response. A 429 waits with exponential backoff and respects `Retry-After`; normal request rejections return a client response from this service.

## Moving off the incumbent

Use an existing collection with asset-ingestion, processing-jobs, and creator-delivery guidance. Point a small group of media operators at `/ask`, compare each answer against the incumbent, and move over one handbook lane at a time. Keep the incumbent path available while the delivery receipt is still being checked. If you need to roll back, send those operators back to the incumbent endpoint and leave the handbook collection unchanged so you can compare results.

## Check the decision

The focused test uses the input `Which processing job should we compare after transcode?` and expects `Compare completed processing jobs before moving job traffic.` Run it locally with:

This example stays intentionally narrow: handbook retrieval and a single `/ask` route. Authentication and operator interfaces belong in the surrounding service.

## Production notes: Media Knowledge Cutover Bot

The snippet above is kept copy-paste simple. Before you ship, a few **required** steps: The details below apply to Media Knowledge Cutover Bot.

**Account & key**

**Media Knowledge Cutover Bot:** One key from the [Infrai console](https://infrai.cc) (Google/GitHub sign-in, **$2 sign-up credit**) covers every capability under one wallet and one bill. Account, credit and limits: https://docs.infrai.cc.

**Media Knowledge Cutover Bot: AI calls & cost**
- **Media Knowledge Cutover Bot:** AI is OpenAI-compatible, so keep your OpenAI client and set `base_url="https://api.infrai.cc/v1"`. `model:"auto"` sends traffic to the best/cheapest live vendor; pin `"deepseek-chat"`/`"gpt-4o-mini"` when you need a fixed target.
- **Media Knowledge Cutover Bot:** Every response includes cost/vendor in the extra `infrai` field + `X-Infrai-*` headers; choose the cheapest model that still does the job and watch `GET /v1/account/usage`.