/**
 * Title matching used to tell anime ids from manga ids in relations.
 *
 * @module domains/manga/mappers/manga-related/helpers
 */
import { MIN_TITLE_TOKEN_LENGTH, TITLE_STOP_WORDS } from './constants'

/**
 * Words of a title that can identify its franchise: lower case letters and
 * digits, at least {@link MIN_TITLE_TOKEN_LENGTH} long, minus stop words.
 *
 * @param title - Any title (romaji, English, Japanese)
 * @returns The distinct tokens
 */
export const getTitleTokens = (title: string): Set<string> =>
  new Set(
    title
      .toLowerCase()
      .split(/[^\p{L}\p{N}]+/u)
      .filter(
        (token) =>
          token.length >= MIN_TITLE_TOKEN_LENGTH && !TITLE_STOP_WORDS.has(token)
      )
  )

/**
 * Whether any candidate title shares a franchise word with a source title.
 *
 * @param sources - Titles of the work being viewed
 * @param candidates - Titles of the related entity (empty ones are ignored)
 * @example
 * ```ts
 * sharesTitleWord(['Berserk'], ['Kenpuu Denki Berserk']) // true
 * sharesTitleWord(['Berserk'], ['Pita-Ten']) // false
 * ```
 */
export const sharesTitleWord = (
  sources: string[],
  candidates: (string | null | undefined)[]
): boolean => {
  const known = new Set(sources.flatMap((title) => [...getTitleTokens(title)]))
  return candidates.some((candidate) =>
    candidate
      ? [...getTitleTokens(candidate)].some((token) => known.has(token))
      : false
  )
}
