/**
 * Dates, numbers and names of a draft that nothing but a headline gives. Feed
 * headlines are free text: they steer the writer and the second reading.
 * An ordinal, the season of the event, and what two outlets say are enough.
 *
 * @module domains/news/utils/headline-support/util
 */
import { checkNewsDraft } from '@ai/agents/news-writer/check-draft'
import type { NewsBlock, NewsDraft } from '@news/types'
import type { Doubt } from '@news/utils/news-doubts'
import type { StoryInput } from '@news/utils/story-input'

const KINDS = new Set(['date', 'number', 'name'])
const ORDINAL =
  /^(\d+(st|nd|rd|th)|first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth)$/i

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

const words = (text: string) =>
  ` ${(text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).join(' ')} `

type Built = Pick<StoryInput, 'input' | 'support' | 'headlines' | 'season'>

/** Two independent outlets say it in their headline. */
const isAgreed = (text: string, headlines: Built['headlines']) =>
  new Set(
    headlines
      .filter(({ title }) => words(title).includes(words(text)))
      .map(({ source }) => source)
  ).size > 1

export const headlineDoubts = (built: Built, draft: NewsDraft): Doubt[] => {
  const { input, support, headlines, season } = built
  if (headlines.length === 0) return []
  const article = articleOf(draft)
  const keyOf = ({ kind, text }: { kind: string; text: string }) =>
    `${kind}:${text}`
  const already = new Set(checkNewsDraft(input, article).map(keyOf))
  const found = new Map(
    checkNewsDraft({ ...input, facts: support }, article)
      .filter((item) => KINDS.has(item.kind) && !already.has(keyOf(item)))
      .map((item) => [keyOf(item), item])
  )
  return [...found.values()]
    .filter(
      ({ kind, text }) =>
        !(kind === 'number' && (ORDINAL.test(text) || text === season)) &&
        !isAgreed(text, headlines)
    )
    .map(({ kind, text }) => ({ code: 'headline', kind, quote: text }))
}
