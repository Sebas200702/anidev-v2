# AI module

Objective: a reusable server-side AI module that rotates free LLM services within their quotas, with our own specific agents on top. First consumer: the news writer (`odd/tasks/news-section.md`, not on this branch yet).
Branch: `feat/ai-module` from `master` (v0.80.0), worktree `anidev-v2-wt/ai-module`. Delivery: `ask-on-risk`. Tests: `bun run test` (focused: `bunx vitest run src/lib/ai`). RDD is off in this clone.

## Specs

- **S1 — Purpose.** User: "contruir nuestro modulo de ia que rote varios servicios gratuitos para asi poder re usarlo en las diversass integraciones a futuro con la ia vamos a crear nuestros custom agents especificos que se encarguen". Reference: `https://github.com/Sebas200702/ai-service`.
- **S2 — SDK.** Vercel AI SDK 7 (`ai`) with `@ai-sdk/openai-compatible`; approved by the user (L2, L3). No Vercel hosting and no AI Gateway. Only `src/lib/ai` imports these packages: callers and agents use our own interface, so the SDK can be replaced in one place.
- **S3 — Cost.** User: "busca la opcion mas barata que tienda a 0 el gasto". Only free allocations. A call that would pass a configured daily limit is not made. No paid fallback.
- **S4 — Providers (assumption, from official pages on 2026-12-26).** Each one is active only when its key is set; with none set the module reports itself unavailable and the app still boots. Limits live in one config file with the source URL beside them, and each has an env override only where needed.
  - Groq: `https://api.groq.com/openai/v1`, model `openai/gpt-oss-120b`, 10 requests/min, 100 requests/day, 8,000 tokens/min, 200,000 tokens/day.
  - Cloudflare Workers AI: `https://api.cloudflare.com/client/v4/accounts/{account_id}/ai/v1`, model `@cf/google/gemma-4-26b-a4b-it`, 10,000 neurons/day, reset at 00:00 UTC; 9,091 neurons per 1M input tokens and 27,273 per 1M output tokens.
  - OpenRouter: `https://openrouter.ai/api/v1`, model `google/gemma-4-31b-it:free`, 20 requests/min, 50 requests/day.
  - More providers follow (L5): "entre mas mejor". Adding one is a data entry plus its env key. Each entry states its terms (production, evaluation, unclear) and whether it trains on inputs; whatever its terms, an entry is on when its key is set (L9: "usa todos los modelos porfa"), and an env deny-list turns single providers off. Still left out: services that need a spoofed client, resold access, and anything that can bill a card.
- **S5 — Rotation.** Pick, among providers able to serve the request, the one with the largest share of its daily quota left. Try every eligible provider once before failing; the reference stopped after two.
- **S6 — Quota.** Before a call, reserve the estimated usage atomically in Dragonfly (per minute and per UTC day); after it, correct to the real usage. Counters are shared by all app instances. If Dragonfly is down, do not call: an uncounted call could break S3.
- **S7 — Cooldown.** 429 uses `retry-after` when present, else a default; 5xx and timeouts get a short cooldown; 401/403 a long one plus an error log. Other 4xx mean a bad request: fail at once, no rotation.
- **S8 — Agents.** `defineAgent({ name, instructions, inputSchema, outputSchema, limits })` returns a typed `run(input)`. Input and output are validated with Zod; output that does not match the schema counts as a failed attempt and moves to the next provider.
- **S9 — Result.** Success carries output, provider, model, attempts, tokens and latency. Failure is a typed error that tells apart: unavailable (no provider configured), exhausted (all over quota or cooling down), and failed. Callers use it to fall back, for example to a template.
- **S10 — Privacy and terms.** No user data in prompts, except the image a visitor submits to image search (S13). One account per provider: OpenRouter's terms ban several accounts to get around limits. Logs carry agent, provider, tokens and latency, never keys, prompts or outputs.
- **S11 — Usage history.** Calls are recorded in Postgres (agent, provider, model, status, tokens, latency, date), without prompts or outputs. A failed write never fails the call.

- **S12 — Images and other modalities.** User (L6): "captura todos incluñendo los de imagenes". The registry holds providers of every modality (text, image, vision, transcription, speech, embedding) with their quotas in their own unit. T1 builds text; T6 adds image generation on the same rotation. Generated images are stored through `@lib/storage`, never served from a provider URL.
- **S13 — Image search uses this module.** User (L9): "elimina la integracion en el servicio de image serch y usa nuestro servicio". Both direct calls go (`vision-llm.ts` open identification, `llm-client.ts` grounded disambiguation with several images) and become two agents. The `IMAGE_SEARCH_LLM_*` variables are removed. Prompts, parsing, thresholds, cascade order, `llmHint` and the API response stay the same. Rotation stays inside `IMAGE_SEARCH_BUDGET_MS` and honours the abort signal; no provider or a spent quota behaves like today's missing key.
  - Training on inputs does not exclude a provider (L10). Assumption: visitor images are not sent to NVIDIA, whose terms ban personal data. The privacy page names the use of third-party AI services for image search.

Out of scope: streaming, tools, a public HTTP endpoint. Add them when a feature needs them.

## Tasks

- **T1** [S2-S7, S9, S10] Core: env, provider config, quota ledger, cooldown, selection, runner — delegated (one writer with T2) — in progress
- **T2** [S1, S8, S9] `defineAgent` and docs (AGENTS.md section, `.env.example`) — delegated, same writer — in progress
- **T3** [S11] Usage table, migration and recorder — blocked by T1
- **T4** [S3-S9] Live trial with real keys: Spanish quality on five real stories per provider, quota headers, structured output — blocked by T1, T2 and keys created by the user
- **T5** [S8] News writer agent — belongs to the news feature; blocked by T4
- **T6** [S12] Executors for every modality, one file each, in this order: vision (needed by T8), image (results stored through `@lib/storage`), transcription, speech, embedding. User (L7): "transcrpcion todos", "todos" — blocked by T1 and the research
- **T7** [S4, S12] Add every verified provider from the three research passes — blocked by T1
- **T8** [S13] Move image search to the module and delete its own client — blocked by T6 (vision) and the Gemini entry of T7. Before deploying, production needs the new `AI_*` keys: the old variable stops working

Risk: item 5 (new dependencies) and item 2 (new secrets): independent review before a PR.

## Log

- **L1** (2026-12-26, user): "sabes que usa esto de referencia https://github.com/Sebas200702/ai-service para contruir nuestro modulo de ia que rote varios servicios gratuitos para asi poder re usarlo en las diversass integraciones a futuro con la ia vamos a crear nuestros custom agents especificos que se encarguen en lugar de vercel ia sdk lo vamos a contruir con este https://strandsagents.com/ o conviene mejor vercel sdk"
- **L2** (2026-12-26, recommendation): AI SDK 7. The reference already uses AI SDK 6. Strands 1.30 requires AWS Bedrock packages and documents its AI SDK adapter for `LanguageModelV3`; AI SDK 7 uses V4.
- **L3** (2026-12-26, user): "si hazlo"
- **L5** (2026-12-26, user): "y el free tier de gemini y los demas servicios que esta alli , github , cerebras , cohere y todos los que tengan frre tier e incluso busca mas entre mas mejor tenems mas inferencia gratis". Two research passes launched; S4 extended.
- **L6** (2026-12-26, user): "captura todos incluñendo los de imagenes". S12, T6 and T7 added; third research pass launched for image, vision, audio and embeddings.
- **L7** (2026-12-26, user): "transcrpcion todos"; then "todos". Read as: build every modality, not only register it. T6 widened.
- **L9** (2026-12-26, user): "elimina la integracion en el servicio de image serch y usa nuestro servicio , admes ten en cuenta que este no es un proyecto por amor a el arte que no busca facturar es solo una prueba un prototipo usa todos los modelos porfa". S4 defaults changed, S13 and T8 added. The "off" marks in L8 no longer apply to OVHcloud, Kilo, Cohere, SambaNova and NVIDIA; Vercel stays out while it needs a card, SiliconFlow while it needs a Chinese ID.
- **L11** (2026-12-26, research on the other modalities; input for T6 and T7). `~` marks our arithmetic. Cloudflare's 10,000 neurons/day are one pool: its figures are alternatives, never additive.
  - Vision: Cloudflare `@cf/google/gemma-4-26b-a4b-it` (~579 images/day at 1,000 in + 300 out), Groq `qwen/qwen3.8-27b` (100 requests/day), OpenRouter `google/gemma-4-31b-it:free` (shares the 50/day), Z.ai `glm-4.6v-flash` and Gemini `gemini-3.5-flash-lite` (limits not published).
  - Image: Cloudflare `@cf/black-forest-labs/flux-1-schnell` (~173/day at 1024², 4 steps; ~57 if the step price is per tile), `flux-2-klein-4b` (~95/day, also edits, inputs under 512²); AI Horde (`https://aihorde.net/api/v2`, queued, own free key); NVIDIA `black-forest-labs/flux.1-schnell` (limits not found). Gemini has no free image quota.
  - Transcription: Groq `whisper-large-v3` and `-turbo` (120 min/day each, 100 requests, 25 MB), Cloudflare `whisper-large-v3-turbo` (~214 min/day), Gemini `gemini-transcribe-1` (not published), ElevenLabs (4.5 h/month).
  - Speech: Cloudflare `aura-1` (~7,333 characters/day; `melotts` may be retired), Groq `canopylabs/orpheus-v1-english` (English only), OpenRouter `fish-audio/s3-pro:free`, Gemini `gemini-3.8-flash-tts` (not published), ElevenLabs (10,000 credits/month, attribution required).
  - Embeddings and reranking: Cloudflare `@cf/baai/bge-m3` (~9.3M tokens/day), `@cf/google/embeddinggemma-2`, `bge-reranker-base`; Gemini `gemini-embedding-2`; OpenRouter `nvidia/nemotron-3.5-embed-8b:free`; Cohere (shares 1,000 calls/month). Vectors of different models are not comparable: an index is tied to one model, so embeddings never rotate across models.
  - Out: Z.ai China, SiliconFlow and ModelScope (Chinese phone or ID), Azure and Google Cloud speech (terms or billing not settled), one-time credits.
  - Groq's published table is labelled Developer plan in this pass: confirm the free limits in the account console before T4.
- **L10** (2026-12-26, user): "no importa si entrena o no usa los que se puedan y que aporten".
- **L8** (2026-12-26, research on the reference providers and on new text providers; input for T7). Clauses were partly read through page summaries: re-read each one before its entry goes live.
  - Candidates, on by default: Gemini (`https://generativelanguage.googleapis.com/v1beta/openai/`, `gemini-3.5-flash-lite`; quota only in the account dashboard, resets at midnight Pacific, trains on free inputs; terms require the paid tier for API clients offered to EEA, UK and Swiss users, so background jobs only), Z.ai (`https://api.z.ai/api/paas/v4/`, `glm-4.7-flash`; limits not published, `json_object` only; terms forbid removing AI identifiers from outputs), Requesty (`https://router.requesty.ai/v1`, `google/gemma-4-31b-it`; 200 requests/day, no JSON mode, one account).
  - Unclear, off until the terms are settled: OVHcloud (`https://oai.endpoints.kepler.ai.cloud.ovh.net/v1`; no key, 2 requests/min per IP and model; marketing page frames it as playground use), Kilo (allowance not published, trains on inputs, perpetual licence on data), SiliconFlow (Chinese real-name ID).
  - Off because of S3: Vercel AI Gateway (5 USD/month credit, card required, Hobby plan is non-commercial).
  - Evaluation only, off: Cohere (1,000 calls/month), SambaNova (20 requests/day per model), NVIDIA.
  - Rejected: OpenCode Zen (free models only from its own client), LLM7 (looks like unauthorised resale), Mistral, Cerebras, GitHub Models, Hugging Face, Together, DeepInfra, and one-time credits. Not settled: Pollinations, ModelScope, Ollama Cloud.
- **L4** (2026-12-26, provider terms). Groq: its services agreement bars training on inputs, no production ban found; the limits page does not name the plan for the numbers in S4 (read as the free plan, inferred). Cloudflare: "does not use Customer Content processed by Workers AI to train AI models"; on the free plan, calls over the allocation fail. OpenRouter: some free models may train on inputs. Rejected: GitHub Models (retired 2026-07-30), Cerebras (one-time trial credit), NVIDIA (trial terms not read), Mistral (no free API), Gemini (free quotas not found, content used to improve products). Sources: https://console.groq.com/docs/rate-limits, https://developers.cloudflare.com/workers-ai/platform/pricing/, https://developers.cloudflare.com/workers-ai/platform/data-usage/, https://openrouter.ai/docs/api-reference/limits, https://openrouter.ai/terms
