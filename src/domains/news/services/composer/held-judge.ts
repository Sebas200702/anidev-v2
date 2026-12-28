/**
 * What two readers say today of a stored draft nobody had read. Its text stays;
 * what the row already said of it stays too, but for what a reading renews.
 *
 * @module domains/news/services/composer/held-judge
 */
import { pageReading } from '@news/cache/page-reading'
import { withoutRepeats } from '@news/mappers/source-page'
import type {
  DueDraft,
  Evidence,
  StoryRecord,
} from '@news/repositories/news-draft'
import { readSourcePages } from '@news/services/source-pages'
import { type Doubt, type DoubtCode, newsDoubts } from '@news/utils/news-doubts'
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
import { hashOfPages } from './tries'
import { readTwice } from './two-readers'
import { isAllFound, verdictsOf } from './verdicts'

/** Of the writing, or of the switch as it was: nothing here undoes them. */
const KEPT = new Set<DoubtCode>([
  'unconfirmed',
  'headline',
  'no-entry',
  'auto-off',
  'sources-changed',
  'error',
  'orders',
  'facts-changed',
  'cut',
])
/** What code found grave or denied at the writing. */
const FLAGGED = ['grave', 'denied']

const flaggedIn = (doubts: readonly Doubt[]) =>
  doubts.flatMap(({ code, kind = '', quote }) =>
    code === 'unsupported' && FLAGGED.includes(kind) && quote ? [quote] : []
  )

/** @returns Nothing to decide without a page, or without an answer */
export const judgeHeld = async (stored: StoryRecord, due: DueDraft) => {
  const isAuto = isAutoOn()
  const { story } = isAuto
    ? withSureLinks({ story: stored })
    : { story: stored }
  const found = await readSourcePages(story.signals)
  const pages = withoutRepeats(found.pages)
  if (pages.length === 0) return { isOutOfQuota: false }
  const material = await loadMaterial(story)
  const built = buildStoryInput(material)
  const { catalog } = readCatalog(material)
  const seen = await readTwice({ pages }, catalog, due.draft)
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
  const before = due.doubts
    .filter(({ code }) => KEPT.has(code) && !(isAuto && code === 'no-entry'))
    .map(({ shown: _, ...doubt }) => doubt)
  const decide = (now: Evidence): Doubt[] => {
    const fresh = newsDoubts({
      ...now,
      ...known,
      publishedToday: isAuto ? now.publishedToday : 0,
      // Read against today's pages: for a person that is what counts.
      isStillShown: now.isStillShown && (isSame || !isAuto),
    }).filter(({ code }) => !before.some((doubt) => doubt.code === code))
    const doubts = [...before, ...fresh]
    if (doubts.every(({ code }) => code === 'cut')) return []
    const isChecked = isAllFound(due.draft, verdicts.found)
    return [...doubts, ...(isChecked ? [{ code: 'checked' as const }] : [])]
  }
  return { decide, checkFlags, mark, isOutOfQuota: false }
}
