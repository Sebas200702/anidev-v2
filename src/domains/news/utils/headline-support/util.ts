/**
 * Dates, numbers and names of a draft that nothing but a headline gives. Feed
 * headlines are free text: they steer the writer and the second reading.
 *
 * @module domains/news/utils/headline-support/util
 */
import { checkNewsDraft } from '@ai/agents/news-writer/check-draft'
import type { NewsBlock, NewsDraft } from '@news/types'
import type { Doubt } from '@news/utils/news-doubts'
import type { StoryInput } from '@news/utils/story-input'

const KINDS = new Set(['date', 'number', 'name'])

const textsOf = (block: NewsBlock): string[] => {
  if (block.type === 'list') return block.items
  return 'text' in block ? [block.text] : []
}

const articleOf = ({ title, standfirst, body }: NewsDraft) => ({
  headline: title,
  standfirst,
  body: body.flatMap((block) => {
    const texts = textsOf(block)
    const isHeading = block.type === 'heading'
    return texts.map((text) => ({
      subheading: isHeading ? text : null,
      text: isHeading ? '' : text,
      factIds: [],
    }))
  }),
})

export const headlineDoubts = (
  { input, headlineFactId }: Pick<StoryInput, 'input' | 'headlineFactId'>,
  draft: NewsDraft
): Doubt[] => {
  if (!headlineFactId) return []
  const article = articleOf(draft)
  const facts = input.facts.filter(({ id }) => id !== headlineFactId)
  const keyOf = ({ kind, text }: { kind: string; text: string }) =>
    `${kind}:${text}`
  const already = new Set(checkNewsDraft(input, article).map(keyOf))
  const found = new Map(
    checkNewsDraft({ ...input, facts }, article)
      .filter((item) => KINDS.has(item.kind) && !already.has(keyOf(item)))
      .map((item) => [keyOf(item), item])
  )
  return [...found.values()].map(({ kind, text }) => ({
    code: 'headline',
    kind,
    quote: text,
  }))
}
