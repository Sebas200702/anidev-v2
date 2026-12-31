/**
 * What two readers say today of a stored draft nobody had read. Its text stays;
 * what the row already said of it stays too, but for what a reading renews.
 *
 * @module domains/news/services/composer/held-judge
 */
import { pageReading } from '@news/cache/page-reading'
import { withoutRepeats } from '@news/mappers/source-page'
import type { DueDraft, StoryRecord } from '@news/repositories/news-draft'
import { readSourcePages } from '@news/services/source-pages'
import type { Heard } from '@news/utils/evidence'
import type { Doubt } from '@news/utils/news-doubts'
import {
  buildStoryInput,
  NEWS_LANGUAGE,
  readCatalog,
} from '@news/utils/story-input'
import { isAutoOn } from './auto'
import { loadMaterial } from './material'
import { openIn, vetoed } from './open'
import { placesOf } from './places'
import { graveMatter, graveSentences } from './sensitive'
import { shownBody } from './shown-body'
import { hasNoEntry, withSureLinks } from './sure-links'
import { heldDecision, sentenceMatter } from './held-decide'
import { readingRecord } from './record-of'
import { hashOfPages } from './tries'
import { readTwice } from './two-readers'
import { isAllFound, verdictsOf } from './verdicts'

/** What code found grave or denied at the writing. */
const FLAGGED = new Set(['grave', 'denied'])

const modelsOf = (heard: Heard[]) => [...new Set(heard.map((h) => h.model))]

const flaggedIn = (doubts: readonly Doubt[]) =>
  doubts.flatMap(({ code, kind = '', quote }) =>
    code === 'unsupported' && FLAGGED.has(kind) && quote ? [quote] : []
  )

/** @returns Nothing to decide without a page, or without an answer */
export const judgeHeld = async (stored: StoryRecord, due: DueDraft) => {
  // A rewrite or an edit is a person's: judged as one.
  const isAuto = isAutoOn() && due.isUntouched !== false
  const { story } = isAuto
    ? withSureLinks({ story: stored })
    : { story: stored }
  const found = await readSourcePages(story.signals)
  const pages = withoutRepeats(found.pages)
  if (pages.length === 0) return { isOutOfQuota: false }
  const material = await loadMaterial(story)
  const built = buildStoryInput(material)
  const { catalog } = readCatalog(material)
  const heard: Heard[] = []
  const seen = await readTwice({ pages, heard }, catalog, due.draft)
  if (seen.status !== 'read') {
    return { isOutOfQuota: seen.status === 'failed' && !!seen.isOutOfQuota }
  }
  // Its claims were verified on the pages of the writing: with any other text,
  // or no memory of it, no system publishes it.
  const urls = story.signals.flatMap(({ url }) => (url ? [url] : []))
  const kept = await pageReading.get(urls)
  const mark = due.doubts.find(({ code }) => code === 'read-from')
  const isSame =
    kept?.hash === hashOfPages(pages) &&
    !kept.failures &&
    !kept.until &&
    mark?.detail === story.facts
  const places = placesOf(pages, catalog)
  const open = vetoed(openIn(due.draft, built, places, flaggedIn(due.doubts)))
  const verdicts = verdictsOf(due.draft, open, seen)
  const { reading, unsupported, checkFlags } = verdicts
  const texts = pages.flatMap(({ paragraphs }) => paragraphs)
  const [quote] = isAuto ? graveSentences(built, due.draft, texts) : []
  const matter = graveMatter(story, built, texts, [due.draft.title])
  const known = {
    draft: { ...due.draft, checkFlags, body: await shownBody(story, due) },
    type: story.type,
    events: built.events,
    language: NEWS_LANGUAGE,
    // A main claim nobody confirmed is a doubt the row holds.
    main: { isConfirmed: true, why: '', terms: [] },
    hasFailed: false,
    isSuspicious: found.isSuspicious,
    deceased: built.deceased,
    isAutoOn: isAuto,
    isUnattended: isAuto,
    grave: matter ?? (quote ? { kind: 'sentence' as const, quote } : null),
    hasNoEntry: hasNoEntry(story),
    reading,
    unsupported,
  }
  const { decide, dry } = heldDecision({
    doubts: due.doubts,
    known,
    isAuto,
    isSame,
    isChecked: isAllFound(due.draft, verdicts.found),
    graveOfOwn: matter ?? sentenceMatter(built, due.draft, texts),
  })
  const record = {
    models: { author: due.draft.modelName ?? null, checker: modelsOf(heard) },
    ...readingRecord(found.seen, pages, due.draft, heard),
  }
  return { decide, dry, record, checkFlags, mark, isOutOfQuota: false }
}
