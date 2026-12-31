/**
 * A page request takes most of a minute of the first model's tokens: a round
 * leaves a fresh minute between two, so none falls to a weaker one for that.
 *
 * @module domains/news/services/composer/pace
 */
const FRESH_MS = 60_000

let lastAsked = 0

export const notePageRequest = (): void => {
  lastAsked = Date.now()
}

/** Resolves at once when no request left in the last minute. */
export const freshMinute = async (): Promise<void> => {
  const left = lastAsked + FRESH_MS - Date.now()
  if (left > 0) await new Promise((resolve) => setTimeout(resolve, left))
}
