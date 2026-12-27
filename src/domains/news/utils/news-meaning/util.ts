/**
 * What a draft says against the meaning of its facts, checked without a
 * model: the role of each date, the season number and who is named.
 *
 * @module domains/news/utils/news-meaning/util
 */
import type { NewsCheckFlag } from '@news/types'
import type { StoryInput } from '@news/utils/story-input'
import { wrongDates } from './dates'
import { staleNovelty } from './novelty'
import { seasonsIn } from './seasons'

type Story = Pick<
  StoryInput,
  'dates' | 'season' | 'sourceNames' | 'input' | 'headlines'
> &
  Partial<Pick<StoryInput, 'catalogDates'>>

/** An earlier season, told as such. */
const PAST =
  /\b(first|previous|earlier|original|aired|premiered|debuted|ran|concluded|ended)\b/i

const SENTENCE = /(?<=[.!?])\s+(?=\p{Lu}|["“'])/u

/** The event's season; without one, only what the catalog entry is. */
const allowedSeasons = ({ season, input }: Story) =>
  season
    ? [season]
    : input.catalog.flatMap(({ text }) =>
        seasonsIn(text).map((found) => found.season)
      )

export const meaningFlags = (
  story: Story,
  text: string,
  block: NewsCheckFlag['block']
): NewsCheckFlag[] => {
  const allowed = allowedSeasons(story)
  /** A past sentence may also say what the catalog holds. */
  const dates = (sentence: string) =>
    PAST.test(sentence)
      ? [...story.dates, ...(story.catalogDates ?? [])]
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
  return [
    ...flag(
      'date',
      text.split(SENTENCE).flatMap((s) => wrongDates(s, dates(s)))
    ),
    ...flag(
      'number',
      text.split(SENTENCE).flatMap((s) =>
        seasonsIn(s)
          .filter(({ season }) => !seasons(s).includes(season))
          .map((found) => found.text)
      )
    ),
    ...flag('phrase', staleNovelty(text, story.headlines)),
    ...flag(
      'name',
      story.sourceNames.filter((name) => lower.includes(name.toLowerCase()))
    ),
  ]
}
