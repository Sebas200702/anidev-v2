/**
 * @module lib/db/schemas/ai-call
 *
 * Usage history of the AI module (`ai_call` table): one row per provider
 * attempt.
 *
 * @remarks
 * Never stores prompts, outputs, error text, keys or user ids. Growth is
 * bounded by a row cap pruned on insert at the repository layer.
 */
import {
  bigserial,
  index,
  integer,
  pgTable,
  text,
  timestamp,
} from 'drizzle-orm/pg-core'

/**
 * One provider attempt (`ai_call` table).
 *
 * **Key columns:**
 * - `modality` — `text`, `vision`, …; null when the model id does not tell.
 * - `inputTokens` / `outputTokens` — Null when the call used no tokens.
 * - `amount` / `unit` — Cost in the unit of the provider when it is not tokens
 *   (e.g. `neurons`, `images`).
 */
export const aiCall = pgTable(
  'ai_call',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    agent: text('agent').notNull(),
    provider: text('provider').notNull(),
    model: text('model').notNull(),
    modality: text('modality'),
    status: text('status').notNull(),
    inputTokens: integer('input_tokens'),
    outputTokens: integer('output_tokens'),
    amount: integer('amount'),
    unit: text('unit'),
    latencyMs: integer('latency_ms').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index('ai_call_provider_created_idx').on(t.provider, t.createdAt)]
)
