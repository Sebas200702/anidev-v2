/**
 * From one story to its stored article: published, a draft, or given up.
 *
 * @module domains/news/services/composer/compose
 */
import { composeLock } from '@news/cache/compose-lock'
import type { ExistingArticle } from '@news/repositories/news-draft'
import { newsPublicChange } from '@news/services/public-change'
import type { Mode } from './blocker'
import { templateDraft } from '@news/utils/news-template'
import { buildStoryInput, isBrief } from '@news/utils/story-input'
import { hasArticlePage } from '@news/services/source-pages'
import { isOutdated } from './changed'
import { prepare } from './gate'
import { isKept, mayShorten } from './keep'
import type { LinkedStory } from './link'
import { loadMaterial } from './material'
import { storePlaceholder } from './placeholder'
import { save } from './save'
import { withDeadInText } from './dead'
import { storable } from './short'
import { skip } from './skip'
import { withSureLinks } from './sure-links'
import { type ReadStory, readStorySources } from './sources'
import type { ComposeResult } from './types'
import {
  finalOf,
  isDayFull,
  isUnattended,
  refusal,
  settleOutcome,
} from './unattended'
import { writeDraft, type Written } from './write'

/**
 * Nobody but a person asks a model twice about the same facts.
 *
 * @param facts - Their mark, or that of the request about their pages
 */
const mayAsk = async (id: number, facts: string, mode: Mode) =>
  mode !== 'compose' || (await composeLock.isFirstAsk(id, facts))

/** The article of the pages was asked for already, with their reading. */
const draftOf = async (
  { id, facts }: LinkedStory['story'],
  { built, sources, isAnswered }: ReadStory,
  mode: Mode
): Promise<Written> =>
  sources || isAnswered || (await mayAsk(id, facts, mode))
    ? writeDraft(built, sources, isAnswered)
    : { draft: templateDraft(built), quotaExhausted: false }

export const compose = async (
  linked: LinkedStory,
  previous: ExistingArticle | null,
  mode: Mode
): Promise<ComposeResult> => {
  const isAlone = isUnattended(mode)
  // Nobody confirms an entry that is only likely: it goes, with all it lends.
  const { story, notes } = isAlone
    ? withSureLinks(linked)
    : { story: linked.story, notes: [] }
  const unclear = isAlone ? undefined : linked.unclear
  const material = await loadMaterial(story)
  if (isAlone) {
    // Known by code: neither costs a model.
    const labelled = buildStoryInput(material)
    const reason = refusal(story, labelled)
    if (reason) {
      return storePlaceholder(story, labelled, unclear, { reason, notes })
    }
    if (await isDayFull()) return skip(story.id, 'waiting')
  }
  // A draft left from before is written again: its first asking was another's.
  const isRetry = isAlone && previous !== null
  const read = await readStorySources(
    material,
    async () => isRetry || mayAsk(story.id, `page:${story.facts}`, mode)
  )
  // Outdated text goes at once; the rest waits for its pages.
  if (read.isWaiting && mode === 'compose' && !isOutdated(story)) {
    return skip(story.id, 'waiting')
  }
  const { built, sources } = read
  // Nothing to read behind the headline: no draft, until its facts change.
  if (!isRetry && !built.main.isFound && built.events[0] !== 'business') {
    return skip(story.id, 'too-few-facts')
  }
  // Without its page nothing can be checked: later, or never.
  if (isAlone && !sources) {
    const isOpen = !read.isSpent && hasArticlePage(story.signals)
    const unread = [{ code: isOpen ? 'no-reading' : 'no-facts' } as const]
    return (await settleOutcome(story, read, unread)) === 'discard'
      ? storePlaceholder(story, built, unclear, { reason: 'no-facts', notes })
      : skip(story.id, 'waiting')
  }
  // Studio business, or one sentence: no model, a person decides.
  const isShort = !sources?.article && !read.isFull && isBrief(built)
  if (!built.main.isFound || isShort) {
    const discarded = isAlone ? { reason: 'too-few-facts', notes } : undefined
    return isAlone || mayShorten(story, read, mode)
      ? storePlaceholder(story, built, unclear, discarded)
      : skip(story.id, 'too-few-facts')
  }
  const written = await draftOf(story, read, mode)
  const { quotaExhausted } = written
  if (!isAlone && isKept(story, previous, written, mode)) {
    return skip(story.id, 'no-model', quotaExhausted)
  }
  const waitable = { mode, previous, signals: material.signals }
  const draft = await storable(waitable, read, written.draft)
  if (typeof draft === 'string') return skip(story.id, draft, quotaExhausted)
  const canPublish = mode === 'compose' // only the run nobody asked for
  const judged = withDeadInText(read, draft)
  const ready = await prepare(story, judged, draft, canPublish, unclear)
  sources?.ledger?.log(story.id)
  const isFinal = isAlone && (await finalOf(story, read, ready.foreseen()))
  if (isFinal === 'later') return skip(story.id, 'waiting', quotaExhausted)
  if (isFinal) ready.options = { ...ready.options, isFinal, notes }
  const saved = await save(story.id, previous, ready, mode)
  if (!saved) {
    return skip(story.id, previous ? 'changed' : 'exists', quotaExhausted)
  }
  if (saved.isPublished) await newsPublicChange(saved)
  return {
    status: 'stored',
    isPublished: saved.isPublished,
    ...(saved.isDiscarded && { isDiscarded: true as const }),
    storyId: story.id,
    articleId: saved.id,
    slug: saved.slug,
    composedBy: draft.composedBy,
    checkFlags: ready.draft.checkFlags,
    quotaExhausted,
  }
}
