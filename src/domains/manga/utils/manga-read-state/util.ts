/**
 * Decides what the hero read button does for a chapter-list state.
 *
 * @module domains/manga/utils/manga-read-state/util
 * @remarks
 * Shared by the server (first paint) and the browser (after hydration, saved
 * progress, or a click on a button whose list was still unknown), so both
 * land on the same chapter.
 */
import { clientText } from '@shared/i18n/translate/client'
import { buildChapterHref } from '@manga/utils/manga-chapter-href'
import { pickStartChapter } from '@manga/utils/manga-reading-plan'
import { READ_POLL_INTERVAL_MS, READ_TIMEOUT_MS } from './constants'
import type {
  AwaitChaptersOptions,
  AwaitedChapters,
  ReadChapter,
  ReadState,
} from './types'

/** Sources rarely carry the 0.x chapters a catalog starts with. */
const skipPrologues = (catalog: readonly ReadChapter[]) => {
  const numbered = catalog.filter(({ number }) => number >= 1)
  return numbered.length > 0 ? numbered : catalog
}

/**
 * @param input.catalog - Chapters known to exist, used while none has a source
 * @param input.pending - `true` while providers still hydrate the list; a
 *   partial list is then not trusted to hold the first chapter.
 * @param input.progress - Saved page per chapter id (browser only)
 */
export const resolveReadState = ({
  malId,
  chapters,
  pending,
  progress = new Map(),
  catalog = [],
}: {
  malId: number
  chapters: readonly ReadChapter[]
  pending: boolean
  progress?: ReadonlyMap<number, number>
  catalog?: readonly ReadChapter[]
}): ReadState => {
  const isCatalog = chapters.length === 0 && catalog.length > 0
  if (pending && !isCatalog) return { kind: 'unknown' }
  const choice = pickStartChapter(
    isCatalog ? skipPrologues(catalog) : chapters,
    progress
  )
  const { chapter } = choice
  if (!chapter) return { kind: 'empty' }
  return {
    kind: 'ready',
    chapterId: chapter.id,
    chapterNumber: chapter.number,
    href: buildChapterHref(malId, chapter.id),
    label:
      choice.kind === 'continue'
        ? clientText('Continue ch. {number}', { number: chapter.number })
        : clientText('Start reading'),
  }
}

/**
 * Polls `load` until the list is settled (or the deadline passes).
 *
 * @remarks
 * A deadline while the list is still `pending` is `pending` (a partial list
 * cannot prove which chapter is first, so it is never opened); a deadline
 * with nothing but failures is an `error`. Both become a Retry in the button.
 */
export const awaitChapters = async ({
  load,
  sleep,
  now = Date.now,
  intervalMs = READ_POLL_INTERVAL_MS,
  timeoutMs = READ_TIMEOUT_MS,
}: AwaitChaptersOptions): Promise<AwaitedChapters> => {
  const deadline = now() + timeoutMs
  let isPending = false
  for (;;) {
    try {
      const { chapters, pending } = await load()
      if (!pending) {
        return chapters.length > 0
          ? { status: 'ready', chapters }
          : { status: 'empty' }
      }
      isPending = true
    } catch {
      // keep polling until the deadline
    }
    if (now() >= deadline) break
    await sleep(intervalMs)
    if (now() >= deadline) break
  }
  return isPending ? { status: 'pending' } : { status: 'error' }
}
