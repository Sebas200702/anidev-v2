/**
 * What a story tells of a death, health, violence or conduct of somebody real:
 * whether it is about that, and which sentences only mention it.
 *
 * @module domains/news/services/composer/sensitive
 */
import type { StoryRecord } from '@news/repositories/news-draft'
import type { NewsDraft } from '@news/types'
import type { GateInput } from '@news/utils/news-doubts'
import type { StoryInput } from '@news/utils/story-input'
import { sensitivesIn } from '@news/utils/support/sensitive'
import type { ReadStory } from './sources'
import { textsOf } from './texts'

type Text = Pick<NewsDraft, 'title' | 'standfirst' | 'body'>

/**
 * A source headline or ours tells it. The type and the event of a story are
 * read by the gate itself.
 *
 * @returns Its matter; of a headline of a source, without its words
 */
export const graveMatter = (
  { signals }: Pick<StoryRecord, 'signals'>,
  built: StoryInput,
  pages: readonly string[],
  titles: string[]
): GateInput['grave'] => {
  const headlines = signals.flatMap(({ title }) => title || [])
  const [theirs] = sensitivesIn(headlines, built, [], true)
  const [ours] = sensitivesIn(titles, built, pages, true)
  if (theirs) return { kind: theirs.topic }
  return ours ? { kind: ours.topic, quote: ours.quote } : null
}

/** Our headline as the author gave it too, for code may have replaced it. */
export const titlesOf = ({ sources }: ReadStory, { title }: Text): string[] => [
  title,
  ...(sources?.article ? [sources.article.written.headline] : []),
]

/** The grave sentences of a draft, its headline aside. */
export const graveSentences = (
  built: StoryInput,
  { standfirst, body }: Text,
  pages: readonly string[]
): string[] => {
  const headings = body.flatMap((part) =>
    part.type === 'heading' ? [part.text] : []
  )
  const prose = body.filter(({ type }) => type !== 'heading')
  return [
    ...sensitivesIn(headings, built, pages, true),
    ...sensitivesIn(
      textsOf({ title: '', standfirst, body: prose }).filter(Boolean),
      built,
      pages
    ),
  ].map(({ quote }) => quote)
}
