/**
 * Pluggable machine translation provider.
 *
 * @module domains/music/services/lyrics-translation/provider
 */

/** Languages of one translation request (`source` may be `und`). */
export interface TranslationRequest {
  source: string
  target: string
}

/** Translates lines, answering one string per input line in order. */
export interface TranslationProvider {
  translate(lines: string[], request: TranslationRequest): Promise<string[]>
}
