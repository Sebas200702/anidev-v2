/**
 * Tiny lazy bootstrapper for the quick-search modal.
 *
 * @module domains/search/components/quick-search/boot
 * @remarks
 * Keeps the full quick-search controller (and its player/audio graph) off the
 * initial page bundle. Listens on `document` so it survives `ClientRouter`
 * page swaps, then dynamically imports `./script` on the first open trigger,
 * initializes it once, and hands off all future events to it.
 */

const PREFS_STORAGE_KEY = 'anidev:player:prefs'
const DEFAULT_SEARCH_KEY = '/'

export interface QuickSearchController {
  initQuickSearch: () => void
  openQuickSearch: () => void
}

const isTyping = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement &&
  (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))

const readSearchKey = (): string => {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY)
    if (!raw) return DEFAULT_SEARCH_KEY
    const parsed = JSON.parse(raw) as {
      controls?: { keys?: { search?: unknown } }
    }
    const key = parsed?.controls?.keys?.search
    return typeof key === 'string' && key ? key : DEFAULT_SEARCH_KEY
  } catch {
    return DEFAULT_SEARCH_KEY
  }
}

/**
 * Attaches lightweight trigger listeners on `document` and loads `./script`
 * on first open (click on `[data-quick-search-open]`, `Cmd/Ctrl+K`, or the
 * configured search key outside text inputs).
 *
 * @returns Cleanup function removing the bootstrap listeners.
 */
export const bootQuickSearch = (
  load: () => Promise<QuickSearchController> = () => import('./script')
): (() => void) => {
  let pending: Promise<void> | null = null

  const detach = () => {
    document.removeEventListener('click', onClick)
    document.removeEventListener('keydown', onKeydown)
  }

  const loadAndOpen = (): void => {
    if (pending) return
    detach()
    // Escape pressed while the script is still loading cancels the open.
    let cancelled = false
    const onEscape = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') cancelled = true
    }
    document.addEventListener('keydown', onEscape, true)
    pending = load()
      .then((controller) => {
        document.removeEventListener('keydown', onEscape, true)
        controller.initQuickSearch()
        if (!cancelled) controller.openQuickSearch()
      })
      .catch(() => {
        document.removeEventListener('keydown', onEscape, true)
        pending = null
        attach()
      })
  }

  const onClick = (event: MouseEvent): void => {
    const target = event.target instanceof Element ? event.target : null
    if (!target?.closest('[data-quick-search-open]')) return
    loadAndOpen()
  }

  const onKeydown = (event: KeyboardEvent): void => {
    const dialog = document.getElementById(
      'quick-search'
    ) as HTMLDialogElement | null
    if (!dialog || dialog.open) return
    const isOpenShortcut =
      (event.key === 'k' && (event.metaKey || event.ctrlKey)) ||
      (event.key === readSearchKey() &&
        !isTyping(event.target) &&
        !event.metaKey &&
        !event.ctrlKey)
    if (!isOpenShortcut) return
    event.preventDefault()
    loadAndOpen()
  }

  const attach = () => {
    document.addEventListener('click', onClick)
    document.addEventListener('keydown', onKeydown)
  }

  attach()
  return detach
}
