/**
 * Silent hydration of the manga chapter list.
 *
 * @module domains/manga/components/manga-chapter-list/script
 * @remarks
 * Polls the chapters endpoint with backoff while the server looks for
 * chapters (or nothing is stored yet) and rewrites the rows and the language
 * picker in place. Past the deadline it shows a friendly empty state whose
 * retry polls again. Failures are swallowed: a failed ask counts as pending.
 */
import { pollChapters } from '@manga/utils/chapter-polling'
import { playMangaChapter } from '@player/commands'
import { renderChapters, renderLanguages, setStage } from './render'
import type { ChapterRow } from './render'

interface ChaptersAnswer {
  chapters: ChapterRow[]
  languages: { language: string; count: number }[]
  pending: boolean
}

const fetchChapters =
  (malId: string, language: string) =>
  async (): Promise<ChaptersAnswer | null> => {
    const query = language ? `?lang=${encodeURIComponent(language)}` : ''
    try {
      const response = await fetch(`/api/manga/${malId}/chapters${query}`, {
        headers: { Accept: 'application/json' },
      })
      if (!response.ok) return null
      return ((await response.json()) as { data: ChaptersAnswer }).data
    } catch {
      return null
    }
  }

/** Polls until chapters arrive, then shows them or the empty state. */
const hydrate = async (root: HTMLElement): Promise<void> => {
  const { malId = '', language = '' } = root.dataset
  setStage(root, 'loading')
  const { outcome } = await pollChapters<ChaptersAnswer>({
    fetchState: fetchChapters(malId, language),
    language: language || undefined,
    onState: (state) => {
      const shown = state.chapters.filter(
        (chapter) => !language || chapter.language === language
      )
      if (shown.length > 0) renderChapters(root, malId, shown)
      renderLanguages(
        root,
        state.languages.map((entry) => entry.language),
        language
      )
    },
  })
  if (root.isConnected) setStage(root, outcome === 'ready' ? 'ready' : 'empty')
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
    if (root.dataset.pending === 'true') void hydrate(root)
    root.addEventListener('click', (event) => launch(event, root))
    root
      .querySelector('[data-manga-retry]')
      ?.addEventListener('click', () => void hydrate(root))
    root
      .querySelector<HTMLSelectElement>('[data-manga-language]')
      ?.addEventListener('change', (event) => {
        const lang = (event.target as HTMLSelectElement).value
        window.location.assign(`?lang=${encodeURIComponent(lang)}#chapters`)
      })
  }
}

document.addEventListener('astro:page-load', init)
