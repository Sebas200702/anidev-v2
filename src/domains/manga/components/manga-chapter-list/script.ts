/**
 * Silent hydration of the manga chapter list.
 *
 * @module domains/manga/components/manga-chapter-list/script
 * @remarks
 * Polls the chapters endpoint while the server reports `pending` (or nothing
 * is stored yet) and rewrites the rows in place. Failures are swallowed: the
 * user simply keeps what is already on screen. Gives up after
 * {@link MAX_POLLS} attempts so an idle tab never polls forever.
 */
import { playMangaChapter } from '@player/commands'

const POLL_INTERVAL_MS = 3000
const MAX_POLLS = 10

interface ChapterRow {
  id: number
  number: number
  title: string | null
  pageCount: number | null
}

const CLASS_ROW =
  'text-on-surface hover:bg-surface-raised flex items-center justify-between gap-4 px-4 py-3 text-sm'

const renderRow = (malId: string, chapter: ChapterRow): HTMLLIElement => {
  const item = document.createElement('li')
  const link = document.createElement('a')
  link.href = `/manga/${malId}/chapter/${chapter.id}`
  link.dataset.chapterId = String(chapter.id)
  link.dataset.chapterNumber = String(chapter.number)
  link.className = CLASS_ROW
  const label = document.createElement('span')
  label.className = 'font-medium'
  const titleSuffix = chapter.title ? ` — ${chapter.title}` : ''
  label.textContent = `Chapter ${chapter.number}${titleSuffix}`
  link.append(label)
  if (chapter.pageCount) {
    const pages = document.createElement('span')
    pages.className = 'text-on-surface-muted'
    pages.textContent = `${chapter.pageCount} p.`
    link.append(pages)
  }
  item.append(link)
  return item
}

const hydrate = async (root: HTMLElement): Promise<boolean> => {
  const { malId = '', language = '' } = root.dataset
  const query = language ? `?lang=${encodeURIComponent(language)}` : ''
  try {
    const response = await fetch(`/api/manga/${malId}/chapters${query}`, {
      headers: { Accept: 'application/json' },
    })
    if (!response.ok) return true
    const { data } = (await response.json()) as {
      data: { chapters: ChapterRow[]; pending: boolean }
    }
    const rows = root.querySelector('[data-manga-chapter-rows]')
    if (rows && data.chapters.length > 0) {
      rows.replaceChildren(...data.chapters.map((c) => renderRow(malId, c)))
      root.querySelector('[data-manga-empty]')?.setAttribute('hidden', '')
    }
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
    root.addEventListener('click', (event) => launch(event, root))
    root
      .querySelector<HTMLSelectElement>('[data-manga-language]')
      ?.addEventListener('change', (event) => {
        const lang = (event.target as HTMLSelectElement).value
        window.location.assign(`?lang=${encodeURIComponent(lang)}#chapters`)
      })
  }
}

document.addEventListener('astro:page-load', init)
