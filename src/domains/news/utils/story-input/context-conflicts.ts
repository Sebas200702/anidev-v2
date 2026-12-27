/**
 * Where our catalog contradicts the news.
 *
 * @module domains/news/utils/story-input/context-conflicts
 */
import { sameName } from './clashes'
import { overlaps, writtenDate } from './dates'
import { roleGroup } from './keys'
import type { CatalogContext, ReportedFacts } from './types'

/** "January 7 at 24:00" is January 8: outlets keep the broadcaster's day. */
const isLateNight = (said: string, ours: string) => {
  const year = said.startsWith('-') ? ours.slice(0, 4) : said.slice(0, 4)
  const next = Date.parse(`${year}${said.slice(-6)}`) + 24 * 60 * 60 * 1000
  return /-\d\d-\d\d$/.test(said) && Date.parse(ours) === next
}

/**
 * Our entry of the announced season against the news: only that entry can
 * contradict it, an earlier season may differ.
 */
export const contextConflicts = (
  { announced, studios }: CatalogContext,
  { claims }: ReportedFacts
): string[] => {
  if (!announced) return []
  const { from } = announced
  return claims.flatMap((claim) => {
    if (claim.kind === 'studio' && studios.length) {
      return studios.some((studio) => sameName(studio, claim.text))
        ? []
        : [
            `The studio differs: ${claim.text} (news) vs ${studios[0]} (our catalog)`,
          ]
    }
    const isStart =
      claim.kind === 'date' && roleGroup(claim.date.role) === 'premiere'
    return isStart &&
      from &&
      !overlaps(claim.date.value, from) &&
      !isLateNight(claim.date.value, from)
      ? [
          `The date differs: ${writtenDate(claim.date.value)} (news) vs ` +
            `${writtenDate(from)} (our catalog)`,
        ]
      : []
  })
}
