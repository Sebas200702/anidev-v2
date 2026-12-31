/**
 * The writer's answer into the typed blocks we store.
 *
 * @module domains/news/mappers/news-draft/mapper
 */
import type { NewsArticle as WriterArticle } from '@ai/agents'
import { checkNewsDraft } from '@ai/agents/news-writer/check-draft'
import { newsBodySchema } from '@news/schemas'
import { withoutPlaceMarks } from './place-marks'
import type { NewsBlock, NewsCheckFlag, NewsDraft } from '@news/types'
import { plainHeadline } from '@news/utils/headline-copied'
import { repeatsHeadline, withoutRepeat } from '@news/utils/headline-repeats'
import { meaningFlags } from '@news/utils/news-meaning'
import { titlesOf } from '@news/utils/source-claims/titles'
import type { StoryInput } from '@news/utils/story-input'

const toBlocks = (story: StoryInput, { body }: WriterArticle) => {
  const blocks: NewsBlock[] = []
  /** Block of each written paragraph, to place its warnings. */
  const at = body.map(({ subheading, text }, index) => {
    if (subheading) blocks.push({ type: 'heading', text: subheading })
    const block = blocks.push({ type: 'paragraph', text }) - 1
    if (index === 0 && story.trailerId) {
      blocks.push({ type: 'trailer', youtubeId: story.trailerId })
    }
    return block
  })
  return { blocks, at }
}

/** "Rin‑Sin" with a non-breaking hyphen is the same name as "Rin-Sin". */
const plainDashes = (article: WriterArticle): WriterArticle =>
  JSON.parse(JSON.stringify(article).replace(/[‐‑]/g, '-'))

/** The headline is told once. */
const withoutRepeats = (
  article: WriterArticle,
  names: string[]
): WriterArticle => {
  const { standfirst, body } = article
  const headline = plainHeadline(article.headline, names)
  return {
    ...article,
    headline,
    standfirst: repeatsHeadline(standfirst, headline) ? '' : standfirst,
    body: body.map((part, index) =>
      index === 0 ? { ...part, text: withoutRepeat(part.text, headline) } : part
    ),
  }
}

/**
 * @param check - What the article says that its sources do not
 * @param places - Those of the pages and the catalog the writer was given
 * @throws When the answer does not fit the body contract
 */
export const toModelDraft = (
  story: StoryInput,
  written: WriterArticle,
  check = (article: WriterArticle) => checkNewsDraft(story.input, article),
  places: ReadonlySet<string> = new Set(story.input.catalog.map(({ id }) => id))
): Omit<NewsDraft, 'modelName'> => {
  const unmarked = withoutPlaceMarks(plainDashes(written), places)
  const article = withoutRepeats(unmarked, titlesOf(story))
  const { blocks, at } = toBlocks(story, article)
  const warnings = check(article).map(
    ({ kind, text, paragraph }): NewsCheckFlag => ({
      kind,
      text,
      block: typeof paragraph === 'number' ? at[paragraph] : paragraph,
    })
  )
  const meaning = [
    ...meaningFlags(story, article.headline, 'headline'),
    ...meaningFlags(story, article.standfirst, 'standfirst'),
    ...blocks.flatMap((block, index) =>
      block.type === 'paragraph' || block.type === 'heading'
        ? meaningFlags(story, block.text, index)
        : []
    ),
  ]
  return {
    title: article.headline,
    standfirst: article.standfirst,
    body: newsBodySchema.parse(blocks),
    composedBy: 'model',
    checkFlags: [
      ...warnings,
      ...meaning,
      ...story.conflicts.map((text): NewsCheckFlag => ({
        kind: 'source-conflict',
        text,
        block: null,
      })),
    ],
  }
}
