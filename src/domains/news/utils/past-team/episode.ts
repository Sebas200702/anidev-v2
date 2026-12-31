/**
 * What a page that announces one new episode tells of another that ran, taken
 * out of what the author reads. In doubt a paragraph stays. Pure.
 *
 * @module domains/news/utils/past-team/episode
 */
import { announcedIn } from '@news/utils/source-claims/announced-episode'
import { episodeTitles, UNNAMED } from '@news/utils/source-claims/episode-words'
import { holds } from '@news/utils/source-claims/words'

/** Told of what comes, it may be part of the news. */
const COMING = /\b(?:will|upcoming|next)\b/i

/** Emptied, not removed: a paragraph is cited by its place. */
export const withoutOtherEpisodes = (paragraphs: string[]): string[] => {
  const name = announcedIn(paragraphs)?.short
  if (!name) return paragraphs
  const [headline] = paragraphs
  let isOther = false
  return paragraphs.map((text) => {
    const isNamed = holds(text, name)
    const titles = episodeTitles(text).filter((one) => !holds(headline, one))
    // One names the other episode; those after it speak of `the episode`.
    if (isNamed || !text) isOther = false
    else if (titles.length) isOther = !COMING.test(text)
    else isOther = isOther && UNNAMED.test(text)
    return isOther ? '' : text
  })
}
