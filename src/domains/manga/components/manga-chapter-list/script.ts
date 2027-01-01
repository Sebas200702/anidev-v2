/**
 * Client behaviour of the manga chapter list.
 *
 * @module domains/manga/components/manga-chapter-list/script
 * @remarks
 * Polls the chapters endpoint while the server reports `pending` (or nothing
 * is stored yet) and rewrites the rows in place. Failures are swallowed: the
 * user simply keeps what is already on screen. Gives up after
 * {@link MAX_POLLS} attempts (the loader then offers "Try again", see
 * `polling.ts`) so an idle tab never polls forever. Launching a
 * chapter makes it the player's current item before the link navigates; the
 * reading entry points live in `reading.ts`.
 */
import { LIST_APPENDED_EVENT } from '@components/list-feed/controller'
import { playMangaChapter } from '@player/commands'
import {
  MANGA_LANGUAGE_COOKIE,
  MANGA_LANGUAGE_COOKIE_MAX_AGE,
} from '@manga/utils/manga-language-preference'
import {
  applyChapters,
  findRoot,
} from '@manga/components/manga-read-button/controller'
import { markReading } from './reading'
import { refreshSection } from './refresh'
import { startPolling } from './polling'
import type { ListedChapter } from './types'

const POLL_INTERVAL_MS = 3000
const MAX_POLLS = 10

const hydrate = async (root: HTMLElement): Promise<boolean> => {
  const { malId = '', language = '' } = root.dataset
  const query = language ? `?lang=${encodeURIComponent(language)}` : ''
  try {
    const response = await fetch(`/api/manga/${malId}/chapters${query}`, {
      headers: { Accept: 'application/json' },
    })
    if (!response.ok) return true
    const { data } = (await response.json()) as {
      data: { chapters: ListedChapter[]; pending: boolean }
    }
    const signature = `${data.chapters.length}:${data.chapters[0]?.id ?? ''}`
    if (data.chapters.length > 0 && signature !== root.dataset.signature) {
      if (await refreshSection(root)) markReading(root)
    }
    const hero = findRoot()
    if (hero) applyChapters(hero, data.chapters, data.pending)
    return data.pending || data.chapters.length === 0
  } catch {
    return true
  }
}

const start = (root: HTMLElement): void => {
  if (root.dataset.pending !== 'true') return
  startPolling(root, hydrate, {
    intervalMs: POLL_INTERVAL_MS,
    maxPolls: MAX_POLLS,
  })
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
    artworkUrl: link.dataset.chapterCover ?? artworkUrl,
    mangaType,
  })
}

/** Remembers the picked language, then lets the link navigate. */
const rememberLanguage = (event: MouseEvent): void => {
  const link = (event.target as Element).closest<HTMLElement>(
    'a[data-manga-lang]'
  )
  const language = link?.dataset.mangaLang
  if (!language) return
  document.cookie = `${MANGA_LANGUAGE_COOKIE}=${encodeURIComponent(language)}; path=/; max-age=${MANGA_LANGUAGE_COOKIE_MAX_AGE}; samesite=lax`
}

const init = (): void => {
  for (const root of document.querySelectorAll<HTMLElement>(
    '[data-manga-chapters]'
  )) {
    start(root)
    markReading(root)
    document.addEventListener(LIST_APPENDED_EVENT, () => markReading(root))
    root.addEventListener('click', (event) => {
      rememberLanguage(event)
      launch(event, root)
    })
  }
}

document.addEventListener('astro:page-load', init)
