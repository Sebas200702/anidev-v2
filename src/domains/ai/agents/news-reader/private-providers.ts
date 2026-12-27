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

/** Everyone else, `unknown` included: the ids an agent has to exclude. */
export const TRAINING_PROVIDERS = PROVIDERS.filter(
  (provider) => !isPrivate(provider)
).map(({ id }) => id)
