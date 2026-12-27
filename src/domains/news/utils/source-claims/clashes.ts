/**
 * Where a reading contradicts what the scraper's rules read on the same pages.
 *
 * @module domains/news/utils/source-claims/clashes
 */
import type { Claim, ReportedFacts } from '@news/utils/story-input'
import { fold } from '@news/utils/story-input/clashes'
import { overlaps, writtenDate } from '@news/utils/story-input/dates'
import { roleGroup } from '@news/utils/story-input/keys'

/** Another value for the same thing. How old the labels call it is no matter. */
const clash = (mine: Claim, theirs: Claim): string | null => {
  if (mine.kind === 'date' && theirs.kind === 'date') {
    const isSameRole = roleGroup(mine.date.role) === roleGroup(theirs.date.role)
    return isSameRole &&
      theirs.novelty === 'new' &&
      !overlaps(mine.date.value, theirs.date.value)
      ? `Two dates were read: ${writtenDate(mine.date.value)} and ${writtenDate(theirs.date.value)}`
      : null
  }
  if (mine.kind === 'song' && theirs.kind === 'song') {
    const [a, b] = [mine.song, theirs.song]
    return a.song &&
      fold(a.song) === fold(b.song) &&
      a.slot &&
      b.slot &&
      a.slot !== b.slot
      ? `"${a.song}" was read as the ${a.slot} and as the ${b.slot} song`
      : null
  }
  return null
}

export const clashesOf = (read: ReportedFacts, labelled: ReportedFacts) => {
  const seasons = [read.season, labelled.season]
  return [
    ...(seasons.every(Boolean) && seasons[0] !== seasons[1]
      ? [`Two seasons were read: ${seasons.join(' and ')}`]
      : []),
    ...new Set(
      read.claims
        .filter(({ novelty }) => novelty === 'new')
        .flatMap((mine) =>
          labelled.claims.flatMap((theirs) => clash(mine, theirs) ?? [])
        )
    ),
  ]
}
