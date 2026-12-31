/**
 * An article on a new episode may not give it what its page tells of another:
 * the rule of `ofEpisode`, for sentences. In doubt a sentence goes. Pure.
 *
 * @module domains/news/utils/source-claims/episode-article
 */
import type { StoryInput } from '@news/utils/story-input'
import { shortTitle } from './episode'
import {
  BROADCASTS,
  type Detail,
  detailsIn,
  giverOf,
  isBroadcast,
  isTold,
} from './episode-details'
import { episodeTitles, KIND, NUMBERED, UNNAMED } from './episode-words'
import { without } from './strip'
import { titlesOf } from './titles'
import { holds } from './words'

/** Why such a sentence goes. */
export const OTHER_EPISODE = 'the page tells it of another episode'

const OF_EPISODE = new RegExp(String.raw`\b${KIND}|^(?:it|its)\b`, 'i')
const OF_SERIES =
  /\b(?:anime|series|manga|novels?|franchise|seasons?|volumes?|books?)\b/i
/** Told of what comes, never of the past of the series. */
const COMING = /\b(?:will|new|next|another|upcoming|returns?|joins?)\b/i

type Placed = readonly { id: string; text: string }[]

/**
 * @param places - `S1P2` of the pages and `C1` of our catalog, whose lines are
 *   about the series
 * @returns Whether a sentence tells what the page gives only in paragraphs that
 *   do not name the new episode, unless it is said of the other one by its
 *   title, or of the series; always `false` for any other news
 */
export const episodeReader = (story: StoryInput, places: Placed) => {
  const { events, eventName, work } = story
  if (events[0] !== 'new-episode' || !eventName) return () => false
  const series = work ?? ''
  const name = shortTitle(eventName, series)
  const [own, others] = [[] as string[], [] as string[]]
  for (const { id, text } of places) {
    if (id.startsWith('S')) (holds(text, name) ? own : others).push(text)
  }
  const known = titlesOf(story).filter((title) => title !== eventName)
  const titles = others
    .flatMap(episodeTitles)
    .map((title) => shortTitle(title, series))
    .filter((title) => !known.some((ours) => holds(ours, title)))
  const isTitled = (text: string) => titles.some((title) => holds(text, title))
  const givesOwn = giverOf([...own, ...titlesOf(story)].join('\n'))
  const givesOther = giverOf(others.join('\n'))
  const ofTitled = others
    .filter(isTitled)
    .map((text) => ({ text, gives: giverOf(text) }))
  const givesSeries = giverOf(
    [
      ...others.filter((text) => !isTitled(text) && !UNNAMED.test(text)),
      ...places.flatMap(({ id, text }) => (id.startsWith('C') ? [text] : [])),
    ].join('\n')
  )

  const isOfTitled = (sentence: string, details: Detail[]) =>
    titles.some(
      (title) =>
        holds(sentence, title) &&
        ofTitled.some(
          ({ text, gives }) => holds(text, title) && details.every(gives)
        )
    )
  /** `aired` for `streamed`: every name, number and day is of the series. */
  const isSeriesRun = (said: string) => {
    const exact = detailsIn(said).filter((detail) => !isTold(detail))
    return (
      exact.some(([word]) => /\d/.test(word)) &&
      exact.every(givesSeries) &&
      BROADCASTS.some(givesSeries)
    )
  }
  const isOfSeries = (sentence: string, said: string, details: Detail[]) =>
    !OF_EPISODE.test(said.replace(NUMBERED, '')) &&
    (OF_SERIES.test(said) || known.some((title) => holds(sentence, title))) &&
    details.every(
      (detail) =>
        givesSeries(detail) || (isBroadcast(detail) && isSeriesRun(said))
    )

  return (sentence: string): boolean => {
    const details = detailsIn(sentence).filter(
      (detail) => givesOther(detail) && !givesOwn(detail)
    )
    if (!details.length) return false
    // The words of a title tell nothing by themselves.
    const said = without(sentence, known).trim()
    if (holds(sentence, name) || COMING.test(said)) return true
    return (
      !isOfTitled(sentence, details) && !isOfSeries(sentence, said, details)
    )
  }
}
