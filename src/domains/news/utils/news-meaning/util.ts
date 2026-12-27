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
>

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
  const flag = (kind: NewsCheckFlag['kind'], found: string[]) =>
    found.map((item) => ({ kind, text: item, block }))
  const lower = text.toLowerCase()
  return [
    ...flag(
      'date',
      text.split(SENTENCE).flatMap((s) => wrongDates(s, story.dates))
    ),
    ...flag(
      'number',
      seasonsIn(text)
        .filter(({ season }) => !allowed.includes(season))
        .map((found) => found.text)
    ),
    ...flag('phrase', staleNovelty(text, story.headlines)),
    ...flag(
      'name',
      story.sourceNames.filter((name) => lower.includes(name.toLowerCase()))
    ),
  ]
}
