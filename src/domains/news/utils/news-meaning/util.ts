/**
 * What a draft says against the meaning of its facts, checked without a
 * model: the role of each date, the season number, who is named, and that what
 * was known before is not told as news.
 *
 * @module domains/news/utils/news-meaning/util
 */
import type { NewsCheckFlag } from '@news/types'
import type { StoryInput } from '@news/utils/story-input'
import { KNOWN, oldAsNews, type Told, wordsWithoutFact } from './claims'
import { isOnlyEventDate, wrongDates } from './dates'
import { seasonsIn } from './seasons'

type Story = Told &
  Pick<StoryInput, 'dates' | 'sourceNames' | 'input' | 'catalogDates'>

/** An earlier season, told as such. */
const PAST =
  /\b(first|previous|earlier|original|aired|premiered|debuted|ran|concluded|ended|began|started|died)\b/i

/** News whose own past is part of it. */
const TELL_PAST = ['death', 'ending', 'new-manga', 'license']

const SENTENCE = /(?<=[.!?])\s+(?=\p{Lu}|["“'])/u

/** The event's season; without one, only what the catalog entry is. */
const allowedSeasons = ({ season, input }: Story) =>
  season
    ? [season]
    : input.catalog.flatMap(({ text }) =>
        seasonsIn(text).map((found) => found.season)
      )

/** Does the draft give the date of an event to a season or a release? */
export const tellsEventAsStart = (
  { dates }: Pick<StoryInput, 'dates'>,
  flags: NewsCheckFlag[]
): boolean =>
  flags.some(
    ({ kind, text }) => kind === 'date' && isOnlyEventDate(text, dates)
  )

export const meaningFlags = (
  story: Story,
  text: string,
  block: NewsCheckFlag['block']
): NewsCheckFlag[] => {
  const allowed = allowedSeasons(story)
  // The headline and the summary tell the news: no date of our catalog.
  const isOpening =
    (block === 'headline' || block === 'standfirst') &&
    !TELL_PAST.includes(story.events[0])
  /** A sentence about what is known may also say an older date. */
  const dates = (sentence: string) =>
    !isOpening && (PAST.test(sentence) || KNOWN.test(sentence))
      ? [...story.dates, ...story.catalogDates]
      : story.dates
  const seasons = (sentence: string) =>
    PAST.test(sentence)
      ? [
          ...allowed,
          ...story.input.catalog.flatMap(({ text }) =>
            seasonsIn(text).map((found) => found.season)
          ),
        ]
      : allowed
  const flag = (kind: NewsCheckFlag['kind'], found: string[]) =>
    found.map((item) => ({ kind, text: item, block }))
  const lower = text.toLowerCase()
  const sentences = text.split(SENTENCE)
  return [
    ...flag(
      'date',
      sentences.flatMap((s) => wrongDates(s, dates(s)))
    ),
    ...flag(
      'number',
      sentences.flatMap((s) =>
        seasonsIn(s)
          .filter(({ season }) => !seasons(s).includes(season))
          .map((found) => found.text)
      )
    ),
    ...flag('phrase', wordsWithoutFact(text, story)),
    ...flag(
      'known',
      sentences.flatMap((s) => oldAsNews(s, story))
    ),
    ...flag(
      'name',
      story.sourceNames.filter((name) => lower.includes(name.toLowerCase()))
    ),
  ]
}
