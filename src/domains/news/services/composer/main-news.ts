/**
 * Whether a sentence tells the news of a story. Pure.
 *
 * @module domains/news/services/composer/main-news
 */
import { writtenDate } from '@news/utils/story-input/dates'
import { holds } from '@news/utils/source-claims/words'
import type { StoryInput } from '@news/utils/story-input'
import { namesWork } from './headline-names'

/** Something happens in it. */
const HAPPENS =
  /\b(?:announc|reveal|unveil|confirm|premier|debut|air|broadcast|start|beg[iau]n|launch|open|releas|return|join|perform|sing|stream|direct|end|conclu|delay|postpon|set|gets?|will|new)\w*/i
/** `Jane Roe (Art Director), John Doe (Sound)`, `The staff includes ...`. */
const LIST =
  /\([^)]+\)[^(]*\([^)]+\)|\b(?:staff|cast|crew)\b[^.]*\b(?:includes?|consists?|lists?)\b/i
const PLOT =
  /\b(?:the )?(?:story|plot|narrative|tale)\b[^.]*\b(?:follows?|centers?|revolves?|tells?|covers?)\b/i
const HISTORY =
  /\b(?:aired|premiered|debuted|ran|streamed|began|launched|adapts?|adapted|based on|originally|has progressed|have progressed)\b/i
const LICENCE = /\b(?:licen[sc]\w+|publishes|publisher)\b/i

/** The dates of the news, and its own words but for the titles of the work. */
const ownTerms = ({ main, work, subject, dates, events }: StoryInput) => {
  const own = main.terms.filter((term) => ![work, subject].includes(term))
  const starts = ['new-season', 'new-anime', 'film', 'premiere', 'new-title']
  const days = starts.includes(events[0])
    ? dates
        .filter(({ role }) => role !== 'event' && role !== 'announcement')
        .map(({ value }) => writtenDate(value))
    : []
  return [...own, ...days]
}

/** It gives the value of the main claim, or its date. */
export const tellsClaim = (story: StoryInput, text: string): boolean =>
  ownTerms(story).some((term) => holds(text, term))

const isAside = ({ events }: StoryInput, text: string) => {
  const [event] = events
  return (
    PLOT.test(text) ||
    (LIST.test(text) && event !== 'cast' && event !== 'staff') ||
    (LICENCE.test(text) && event !== 'license') ||
    (HISTORY.test(text) && !['ending', 'death'].includes(event))
  )
}

/** It may be the summary: the work by name, and what happens to it. */
export const tellsNews = (story: StoryInput, text: string): boolean =>
  namesWork(story, text) &&
  tellsClaim(story, text) &&
  HAPPENS.test(text) &&
  !isAside(story, text)
