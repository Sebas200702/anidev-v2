/**
 * Client behaviour of the manga chapter list.
 *
 * @module domains/manga/components/manga-chapter-list/script
 * @remarks
 * Polls the chapters endpoint while the server reports `pending` (or nothing
 * is stored yet) and rewrites the rows in place. Failures are swallowed: the
 * user simply keeps what is already on screen. Gives up after
 * {@link MAX_POLLS} attempts so an idle tab never polls forever. Launching a
 * chapter makes it the player's current item before the link navigates; the
 * reading entry points live in `reading.ts`.
 */
import { playMangaChapter } from '@player/commands'
import {
  MANGA_LANGUAGE_COOKIE,
  MANGA_LANGUAGE_COOKIE_MAX_AGE,
} from '../../utils/manga-language-preference'
import { launchHeroRead, queueFollowing, syncReading } from './reading'
import { renderPage } from './rows'
import type { ChapterRow } from './rows'

const POLL_INTERVAL_MS = 3000
const MAX_POLLS = 10

const hydrate = async (root: HTMLElement): Promise<boolean> => {
  const { malId = '', language = '', page = '1' } = root.dataset
  const query = language ? `?lang=${encodeURIComponent(language)}` : ''
  try {
    const response = await fetch(`/api/manga/${malId}/chapters${query}`, {
      headers: { Accept: 'application/json' },
    })
    if (!response.ok) return true
    const { data } = (await response.json()) as {
      data: { chapters: ChapterRow[]; pending: boolean }
    }
    renderPage(root, data.chapters, Number(page))
    syncReading(
      root,
      data.chapters.map(({ id, number, pageCount }) => [
        id,
        number,
        pageCount ?? 0,
      ])
    )
    return data.pending || data.chapters.length === 0
  } catch {
    return true
  }
}

const start = (root: HTMLElement): void => {
  if (root.dataset.pending !== 'true') return
  let polls = 0
  const tick = async (): Promise<void> => {
    if (!root.isConnected || polls >= MAX_POLLS) return
    polls += 1
    if (await hydrate(root)) setTimeout(tick, POLL_INTERVAL_MS)
  }
  setTimeout(tick, POLL_INTERVAL_MS)
}

/** Makes the clicked chapter the current item, then lets the link navigate. */
const launch = (event: MouseEvent, root: HTMLElement): void => {
  const link = (event.target as Element).closest<HTMLAnchorElement>(
    'a[data-chapter-id]'
  )
  if (!link || event.button !== 0) return
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  const { malId, language, title, artworkUrl, mangaType } = root.dataset
  playMangaChapter({
    malId: Number(malId),
    chapterId: link.dataset.chapterId ?? '',
    chapterNumber: Number(link.dataset.chapterNumber),
    language: language ?? '',
    title: title ?? 'Manga',
    artworkUrl,
    mangaType,
  })
}

const init = (): void => {
  for (const root of document.querySelectorAll<HTMLElement>(
    '[data-manga-chapters]'
  )) {
    start(root)
    syncReading(root)
    root.addEventListener('click', (event) => launch(event, root))
    document
      .querySelector('[data-manga-read]')
      ?.addEventListener('click', (event) =>
        launchHeroRead(root, event as MouseEvent)
      )
    document
      .querySelector('[data-manga-queue]')
      ?.addEventListener('click', () => queueFollowing(root))
    root
      .querySelector<HTMLSelectElement>('[data-manga-language]')
      ?.addEventListener('change', (event) => {
        const lang = (event.target as HTMLSelectElement).value
        document.cookie = `${MANGA_LANGUAGE_COOKIE}=${encodeURIComponent(lang)}; path=/; max-age=${MANGA_LANGUAGE_COOKIE_MAX_AGE}; samesite=lax`
        window.location.assign(`?lang=${encodeURIComponent(lang)}#chapters`)
      })
  }
}

document.addEventListener('astro:page-load', init)
