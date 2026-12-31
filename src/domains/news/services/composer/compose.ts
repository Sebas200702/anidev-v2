/**
 * From one story to its stored article: a draft for the review queue, or with
 * the switch on and no doubt, published. Nothing here ends an article.
 *
 * @module domains/news/services/composer/compose
 */
import { composeLock } from '@news/cache/compose-lock'
import type { ExistingArticle } from '@news/repositories/news-draft'
import { newsPublicChange } from '@news/services/public-change'
import type { Mode } from './blocker'
import { templateDraft } from '@news/utils/news-template'
import { isBrief } from '@news/utils/story-input'
import { isDayFull, mayPublish } from './auto'
import { prepare } from './gate'
import { isKept } from './keep'
import type { LinkedStory } from './link'
import { loadMaterial } from './material'
import { storePlaceholder } from './placeholder'
import { save } from './save'
import { withDeadInText } from './dead'
import { storable } from './short'
import { skip, skipThin } from './skip'
import { withSureLinks } from './sure-links'
import { type ReadStory, readStorySources } from './sources'
import type { ComposeResult } from './types'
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

/** Why an article could not be saved. */
const lostTo = (previous: ExistingArticle | null) =>
  previous ? 'changed' : 'exists'

export const compose = async (
  linked: LinkedStory,
  previous: ExistingArticle | null,
  mode: Mode,
  editorId?: string
): Promise<ComposeResult> => {
  const isAuto = mayPublish(mode)
  // Nobody confirms an entry that is only likely: it goes, with all it lends.
  const { story, notes } = isAuto
    ? withSureLinks(linked)
    : { story: linked.story, notes: [] }
  const unclear = isAuto ? undefined : linked.unclear
  const material = await loadMaterial(story)
  if (isAuto && (await isDayFull())) return skip(story.id, 'waiting')
  const read = await readStorySources(material, () =>
    mayAsk(story.id, `page:${story.facts}`, mode)
  )
  if (read.isWaiting && mode === 'compose') return skip(story.id, 'waiting')
  const { built, sources } = read
  // Nothing to read behind the headline: no draft, until its facts change.
  if (!built.main.isFound && built.events[0] !== 'business') {
    return skipThin(story.id, sources)
  }
  // Studio business, or one sentence: no model, a person decides.
  const isShort = !sources?.article && !read.isFull && isBrief(built)
  if (!built.main.isFound || isShort) {
    const kept = previous && skipThin(story.id, sources)
    return kept ?? storePlaceholder(story, built, unclear, notes)
  }
  const written = await draftOf(story, read, mode)
  const { quotaExhausted } = written
  if (isKept(previous, written)) {
    return skip(story.id, 'no-model', quotaExhausted)
  }
  const waitable = { mode, previous, signals: material.signals }
  const draft = await storable(waitable, read, written.draft)
  if (draft === 'too-few-facts') {
    return skipThin(story.id, sources, quotaExhausted)
  }
  if (typeof draft === 'string') return skip(story.id, draft, quotaExhausted)
  const judged = withDeadInText(read, draft)
  const ready = await prepare(story, judged, draft, mode, unclear, editorId)
  sources?.ledger?.log(story.id)
  ready.options = { ...ready.options, notes }
  const saved = await save(story.id, previous, ready, mode)
  if (!saved) return skip(story.id, lostTo(previous), quotaExhausted)
  if (saved.isPublished) await newsPublicChange(saved)
  return {
    status: 'stored',
    isPublished: saved.isPublished,
    storyId: story.id,
    articleId: saved.id,
    slug: saved.slug,
    composedBy: draft.composedBy,
    checkFlags: ready.draft.checkFlags,
    quotaExhausted,
  }
}
