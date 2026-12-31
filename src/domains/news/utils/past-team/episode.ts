/**
 * What a page that announces one new episode tells of another that ran, taken
 * out of what the author reads. In doubt a paragraph stays. Pure.
 *
 * @module domains/news/utils/past-team/episode
 */
import { shortTitle } from '@news/utils/source-claims/episode'
import { episodeTitles, UNNAMED } from '@news/utils/source-claims/episode-words'
import { holds } from '@news/utils/source-claims/words'

/** One of them, never `New Episodes`. */
const HEADLINE = /\b(?:new|another|extra|bonus|special)\b.*\b(?:episode|ova)\b/i
const ANNOUNCES = /\b(?:announced|revealed|confirmed|will|gets?)\b/i
/** Told of what comes, it may be part of the news. */
const COMING = /\b(?:will|upcoming|next)\b/i

/** @returns The short title of the one episode announced, if that is sure */
const announcedIn = ([headline = '', ...rest]: string[]): string | null => {
  if (!HEADLINE.test(headline)) return null
  const opening = rest.find((text) => episodeTitles(text).length > 0) ?? ''
  const [title, ...others] = new Set(episodeTitles(opening))
  if (!title || others.length || !ANNOUNCES.test(opening)) return null
  return shortTitle(title, headline.replace(/['‘’"“”][^'‘’"“”]+['’"”]/g, ''))
}

/** Emptied, not removed: a paragraph is cited by its place. */
export const withoutOtherEpisodes = (paragraphs: string[]): string[] => {
  const name = announcedIn(paragraphs)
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
