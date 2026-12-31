/**
 * A draft that mostly repeats its page is written again by the next model, told
 * so: cut sentence by sentence, nothing of it would be left to read.
 *
 * @module domains/news/services/composer/own-words
 */
import { authorNewsArticle, type PageArticle } from '@ai/agents/news-author'
import { withoutPastTeam } from '@news/utils/past-team'
import { piecesOf } from '@news/utils/prune-draft/pieces'
import { copiesSource } from '@news/utils/source-claims'
import type { StoryInput } from '@news/utils/story-input'
import { newLedger } from './ledger'
import { namesOf } from './names'
import { sourcesOf } from './page-texts'
import { authorRule } from './rule'
import type { PageDraft, StorySources } from './sources'

/** A few copied sentences are the editor's. */
const LARGE_PART = 0.4
const MIN_COPIED = 4

export const modelOf = (modelName: string) =>
  modelName.slice(modelName.indexOf('/') + 1)

const copiedPart = (
  story: StoryInput,
  { body }: PageArticle,
  sources: string[]
) => {
  const pieces = piecesOf(body.map(({ text }) => text))
  const names = namesOf(story)
  const copied = pieces.filter((piece) => copiesSource([piece], sources, names))
  return { copied: copied.length, share: copied.length / (pieces.length || 1) }
}

const told = (copied: number) =>
  `A first draft was thrown away: ${copied} of its sentences stood in the page word for word. Read a paragraph, then say in your own sentences what it tells, in another order and with other verbs.`

/** One more request, to the models not tried yet. */
export const authorAgain = async (
  story: StoryInput,
  sources: StorySources,
  { catalog }: PageDraft,
  tried: string[],
  note = ''
): Promise<PageDraft | null> => {
  const ledger = sources.ledger ?? newLedger()
  if (!ledger.decide('author', {})) return null
  const rule = [authorRule(story.events), note].filter(Boolean).join('\n')
  const given = withoutPastTeam(sources.pages, story.events, story.season)
  const result = await authorNewsArticle(given, catalog, {
    exclude: [...tried],
    rule,
    maxAttempts: ledger.left('author'),
  })
  const { inputTokens = 0, outputTokens = 0 } = result.ok
    ? result.usage
    : (result.error?.usage ?? {})
  ledger.note('author', {
    requests: (result.ok ? result.requests : result.error?.requests) ?? 1,
    tokens: inputTokens + outputTokens,
    changed: 0,
  })
  if (!result.ok) return null
  const modelName = `${result.provider}/${result.model}`
  return { written: result.output.article, catalog, modelName }
}

/** @returns The draft with fewer copied sentences, of the first and the next */
export const inOwnWords = async (
  story: StoryInput,
  sources: StorySources,
  first: PageDraft
): Promise<{
  article: PageDraft
  /** Models asked so far. */
  tried: string[]
}> => {
  const tried = [modelOf(first.modelName)]
  const texts = sourcesOf(first, sources)
  const { copied, share } = copiedPart(story, first.written, texts)
  if (copied < MIN_COPIED || share < LARGE_PART)
    return { article: first, tried }
  const next = await authorAgain(story, sources, first, tried, told(copied))
  if (!next) return { article: first, tried }
  tried.push(modelOf(next.modelName))
  const isBetter = copiedPart(story, next.written, texts).share < share
  return { article: isBetter ? next : first, tried }
}
