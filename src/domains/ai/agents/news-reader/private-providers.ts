/**
 * Text of a news page goes only to providers that state they do not train on
 * what they receive.
 *
 * @module domains/ai/agents/news-reader/private-providers
 */
import { PROVIDERS } from '@lib/ai/providers/entries'

const isPrivate = ({ trainsOnInputs }: (typeof PROVIDERS)[number]) =>
  trainsOnInputs === false

export const PRIVATE_PROVIDERS = PROVIDERS.filter(isPrivate).map(({ id }) => id)

/**
 * Who reads pages. On 2026-12-27 Cloudflare's gemma-4 finished none of 11
 * readings: it reasons for up to 2,048 tokens at some 50 a second, and the
 * limits are 20 and 45 s.
 */
export const READER_PROVIDER = 'groq'

/** Everyone else, `unknown` included: the ids an agent has to exclude. */
export const TRAINING_PROVIDERS = PROVIDERS.filter(
  (provider) => !isPrivate(provider)
).map(({ id }) => id)
