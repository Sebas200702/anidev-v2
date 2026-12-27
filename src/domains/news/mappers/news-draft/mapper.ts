/**
 * The writer's answer into the typed blocks we store.
 *
 * @module domains/news/mappers/news-draft/mapper
 */
import type { NewsArticle as WriterArticle } from '@ai/agents'
import { checkNewsDraft } from '@ai/agents/news-writer/check-draft'
import { newsBodySchema } from '@news/schemas'
import type { NewsBlock, NewsCheckFlag, NewsDraft } from '@news/types'
import { repeatsHeadline, withoutRepeat } from '@news/utils/headline-repeats'
import { meaningFlags } from '@news/utils/news-meaning'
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
  // Only when the songs are the news; the page shows the rest of the entry.
  if (story.input.storyType === 'music' && story.hasMainAnime) {
    blocks.push({ type: 'catalog', section: 'songs' })
  }
  return { blocks, at }
}

/** "Rin‑Sin" with a non-breaking hyphen is the same name as "Rin-Sin". */
const plainDashes = (article: WriterArticle): WriterArticle =>
  JSON.parse(JSON.stringify(article).replace(/[‐‑]/g, '-'))

/** The headline is told once. */
const withoutRepeats = (article: WriterArticle): WriterArticle => {
  const { headline, standfirst, body } = article
  return {
    ...article,
    standfirst: repeatsHeadline(standfirst, headline) ? '' : standfirst,
    body: body.map((part, index) =>
      index === 0 ? { ...part, text: withoutRepeat(part.text, headline) } : part
    ),
  }
}

/** @throws When the answer does not fit the body contract */
export const toModelDraft = (
  story: StoryInput,
  written: WriterArticle
): Omit<NewsDraft, 'modelName'> => {
  const article = withoutRepeats(plainDashes(written))
  const { blocks, at } = toBlocks(story, article)
  const warnings = checkNewsDraft(story.input, article).map(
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
      ...story.conflicts.map(
        (text): NewsCheckFlag => ({
          kind: 'source-conflict',
          text,
          block: null,
        })
      ),
    ],
  }
}
