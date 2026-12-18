/**
 * Click flow of the hero read button.
 *
 * @module domains/manga/components/manga-read-button/launch
 * @remarks
 * `ready`: launches the chapter through `playMangaChapter` (what a chapter
 * row does) and lets the link navigate softly. `unknown`: shows a loading
 * state, waits for the chapter list, then launches and navigates; a failure,
 * or a list still pending at the deadline, shows an inline error with Retry
 * (a partial list is never opened). Modified clicks keep the plain href.
 */
import { playMangaChapter } from '@player/commands'
import { navigateTo } from '@player/components/MediaShell/browser'
import { awaitChapters } from '@manga/utils/manga-read-state'
import { applyChapters, findRoot, LINK } from './controller'

const setBusy = (root: HTMLElement, busy: boolean): void => {
  const link = root.querySelector<HTMLElement>(LINK)
  if (!link) return
  const label = link.querySelector('[data-manga-read-label]')
  if (busy) link.style.minWidth = `${link.offsetWidth}px`
  link.setAttribute('aria-busy', String(busy))
  link
    .querySelector('[data-manga-read-spinner]')
    ?.classList.toggle('hidden', !busy)
  link.querySelector('[data-manga-read-icon]')?.classList.toggle('hidden', busy)
  if (label) {
    if (busy) link.dataset.idleLabel = label.textContent ?? ''
    label.textContent = busy
      ? 'Loading…'
      : (link.dataset.idleLabel ?? 'Start reading')
  }
}

const ERROR_COPY = 'Could not load the chapters.'
const PENDING_COPY = 'Chapters are still loading. Try again in a moment.'

const showError = (
  root: HTMLElement,
  visible: boolean,
  message: string = ERROR_COPY
): void => {
  const error = root.querySelector<HTMLElement>('[data-manga-read-error]')
  if (!error) return
  const text = error.querySelector('[data-manga-read-error-message]')
  if (text) text.textContent = message
  error.hidden = !visible
}

const loadList = (root: HTMLElement) => async () => {
  const { malId = '', language = '' } = root.dataset
  const query = language ? `?lang=${encodeURIComponent(language)}` : ''
  const response = await fetch(`/api/manga/${malId}/chapters${query}`, {
    headers: { Accept: 'application/json' },
  })
  if (!response.ok) throw new Error(String(response.status))
  const { data } = await response.json()
  return data
}

const launchChapter = (
  root: HTMLElement,
  chapterId: number | string,
  chapterNumber: number
): void => {
  const { language, title, artworkUrl, mangaType, malId } = root.dataset
  playMangaChapter({
    malId: Number(malId),
    chapterId: String(chapterId),
    chapterNumber,
    language: language ?? '',
    title: title ?? 'Manga',
    artworkUrl,
    mangaType,
  })
}

const open = async (
  root: HTMLElement,
  state: { href: string; chapterId: number | string; chapterNumber: number }
): Promise<void> => {
  launchChapter(root, state.chapterId, state.chapterNumber)
  await navigateTo(state.href)
}

/** Waits for the list, then opens the reader at the first chapter. */
export const loadAndRead = async (root: HTMLElement): Promise<void> => {
  const link = root.querySelector<HTMLElement>(LINK)
  if (!link || link.getAttribute('aria-busy') === 'true') return
  showError(root, false)
  setBusy(root, true)
  const result = await awaitChapters({
    load: loadList(root),
    sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  })
  const state =
    result.status === 'ready'
      ? applyChapters(root, result.chapters, false)
      : undefined
  setBusy(root, false)
  if (state?.kind === 'ready') {
    await open(root, state)
    return
  }
  if (result.status === 'empty') {
    link.setAttribute('aria-disabled', 'true')
    const label = link.querySelector('[data-manga-read-label]')
    if (label) label.textContent = 'No chapters yet'
    return
  }
  showError(root, true, result.status === 'pending' ? PENDING_COPY : ERROR_COPY)
}

/** Delegated click handler (bound once on `document`). */
export const handleReadClick = (event: MouseEvent): void => {
  const target = event.target as Element
  const root = findRoot()
  if (!root) return
  if (target.closest('[data-manga-read-retry]')) {
    void loadAndRead(root)
    return
  }
  const link = target.closest<HTMLAnchorElement>(LINK)
  if (!link || !root.contains(link)) return
  if (event.button !== 0) return
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  if (link.getAttribute('aria-disabled') === 'true') {
    event.preventDefault()
    return
  }
  if (link.dataset.state === 'ready') {
    const { chapterId, chapterNumber } = link.dataset
    launchChapter(root, chapterId ?? '', Number(chapterNumber))
    return
  }
  event.preventDefault()
  void loadAndRead(root)
}

/** Space activates the button-like link, as it does a real button. */
export const handleReadKey = (event: KeyboardEvent): void => {
  if (event.key !== ' ') return
  const link = (event.target as Element).closest<HTMLAnchorElement>(LINK)
  if (!link || !findRoot()?.contains(link)) return
  event.preventDefault()
  link.click()
}
