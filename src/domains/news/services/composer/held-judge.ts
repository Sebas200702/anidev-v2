/**
 * What today's pages and two readers say of a stored draft.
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
import { newsDoubts } from '@news/utils/news-doubts'
import { isSureLink } from '@news/utils/news-links'
import {
  buildStoryInput,
  NEWS_LANGUAGE,
  readCatalog,
} from '@news/utils/story-input'
import { loadMaterial } from './material'
import { openIn, vetoed } from './open'
import { placesOf } from './places'
import type { SecondReading } from './reading'
import { sensitiveIn } from '@news/utils/support/sensitive'
import { shownBody } from './shown-body'
import { hasNoEntry, withSureLinks } from './sure-links'
import { textsOf } from './texts'
import { hashOfPages } from './tries'
import { readTwice } from './two-readers'
import { verdictsOf } from './verdicts'

/** @returns `null` when there is no page to compare the text with */
export const judgeHeld = async (
  stored: StoryRecord,
  due: DueDraft,
  used: number
) => {
  const { story } = withSureLinks({ story: stored })
  const found = await readSourcePages(story.signals)
  const pages = withoutRepeats(found.pages)
  if (pages.length === 0) return null
  const material = await loadMaterial(story)
  const built = buildStoryInput(material)
  // The claims were verified on the pages of the writing: any other text, or
  // no memory of it, is for a person.
  const urls = story.signals.flatMap(({ url }) => (url ? [url] : []))
  const kept = await pageReading.get(urls)
  const isSame =
    !!kept && !kept.failures && !kept.until && kept.hash === hashOfPages(pages)
  const headlines = story.signals.flatMap(({ title }) => title || [])
  const known = {
    draft: { ...due.draft, body: await shownBody(story, due) },
    type: story.type,
    events: built.events,
    language: NEWS_LANGUAGE,
    // A main claim nobody confirmed is a doubt the row would hold.
    main: { isConfirmed: true, why: '', terms: [] },
    hasFailed: false,
    isSuspicious: found.isSuspicious,
    deceased: built.deceased,
    isAutoOn: true,
    isUnattended: true,
    sensitive:
      sensitiveIn(
        textsOf(due.draft),
        built,
        pages.flatMap(({ paragraphs }) => paragraphs)
      ) ?? sensitiveIn(headlines, built, [], true),
    hasNoEntry: hasNoEntry(story),
  }
  const free = newsDoubts({
    ...known,
    reading: { status: 'skipped' },
    hasSureMain: story.links.some((link) => link.isMain && isSureLink(link)),
    isAdult: false,
    isStillShown: isSame,
    publishedToday: used,
  })
  const { catalog } = readCatalog(material)
  const answered: SecondReading =
    free.length === 1 && free[0].code === 'no-reading'
      ? await readTwice({ pages }, catalog, due.draft)
      : { status: 'skipped' }
  const isOutOfQuota = answered.status === 'failed' && answered.isOutOfQuota
  const open = vetoed(openIn(due.draft, built, placesOf(pages, catalog), []))
  const { reading, unsupported } = verdictsOf(
    due.draft,
    open,
    answered,
    [],
    true
  )
  const decide = (seen: Evidence) => {
    const isStillShown = seen.isStillShown && isSame
    return newsDoubts({
      ...seen,
      ...known,
      reading,
      unsupported,
      isStillShown,
    })
  }
  return { isUnanswered: answered.status === 'failed', isOutOfQuota, decide }
}
