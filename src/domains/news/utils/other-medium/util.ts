/**
 * Whether the headlines tell of a live-action work, a game or a stage show. Our
 * catalog holds only anime and manga: its entry is then another work. Pure.
 *
 * @module domains/news/utils/other-medium/util
 */
import { without } from '@news/utils/source-claims/strip'

const ACTED =
  /\blive[- ]action\b|\bstage (?:play|musical|show|adaptation)s?\b|\bmusicals?\b/i
const GAME = /\b(?:video ?|mobile |smartphone )?games?\b/i
/** `Foo Game Gets TV Anime` is news of the anime. */
const DRAWN = /\banime\b/i

/** @param names - Titles of the work: `No Game No Life` is no game */
export const isOtherMedium = (
  headlines: readonly string[],
  names: readonly (string | null | undefined)[]
): boolean =>
  headlines.some((headline) => {
    const text = without(headline, names)
    return ACTED.test(text) || (GAME.test(text) && !DRAWN.test(text))
  })
