/**
 * The work a claim says it is about, only in words its page holds.
 *
 * @module domains/news/utils/source-claims/about
 */
import { isNameless } from '@news/utils/news-meaning/parts'
import { seasonsIn } from '@news/utils/news-meaning/seasons'
import { holds } from './words'

export const SEASON =
  /,? \(?(?:the )?(?:season \d+|\d+(?:st|nd|rd|th) season|(?:second|third|fourth|fifth|sixth|final) season)\)?/gi
/** `Foo anime`: a page of anime news just says Foo. */
const MEDIUM = / (?:tv |television )?anime(?: series)?$/i

/** Without its season and medium. */
export const titleOf = (about: string) =>
  about.replace(SEASON, '').replace(MEDIUM, '').trim()

/** The work, or nothing when only a season or part is given. */
export const namedAbout = (about = ''): string =>
  isNameless(about) ? '' : about

/** @returns `null` when the page does not name it */
export const aboutOn = (text: string, about: string): string | null => {
  if (holds(text, about)) return about
  const name = titleOf(about)
  if (!holds(text, name)) return null
  const named = seasonsIn(about).map(({ season }) => season)
  // A first season is no season to name: pages just say the title.
  if (named.every((season) => season === '1')) {
    return about.replace(SEASON, '').trim()
  }
  const told = seasonsIn(text).map(({ season }) => season)
  return named.every((season) => told.includes(season)) ? about : null
}
