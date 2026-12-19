/**
 * Lazy tabs for the anime detail page.
 *
 * @module domains/anime/components/anime-section-nav/script
 * @remarks
 * Progressive enhancement over plain links. A plain left click on a link to
 * a tab of this anime (tab bar or "View all") swaps the panel from the tab's
 * partial (cached per tab), pushes the tab URL and focuses the panel heading;
 * a failed fetch falls back to normal navigation. Partial scripts never run,
 * so every swap dispatches `anime:tab-swapped` (`detail: { tab, panel }`) on
 * `document`. A capture-phase `click` (with `preventDefault()`) keeps the
 * site-wide ClientRouter out of tab clicks; back/forward goes through
 * {@link bindTabTraversal}. Either way the scroll position survives.
 */
import {
  ANIME_TAB_SWAPPED_EVENT,
  type AnimeDetailTab,
  type AnimeTabSwappedDetail,
  type AnimeTabTarget,
  buildAnimeTabHref,
  buildAnimeTabPartialHref,
  matchAnimeTabHref,
} from '@anime/utils/anime-detail-tab'
import { bindTabIndicator } from './indicator'
import { slidePanel } from './slide'
import { bindTabTraversal } from './traversal'
import { isMotionReduced } from '@utils/reduced-motion'

const panelCache = new Map<string, string>()

const isPlainClick = (event: MouseEvent) =>
  !event.defaultPrevented &&
  event.button === 0 &&
  !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)

/** Cached or fetched panel HTML; `undefined` when the partial failed. */
const fetchPanel = async (href: string): Promise<string | undefined> => {
  const cached = panelCache.get(href)
  if (cached !== undefined) return cached
  try {
    const response = await fetch(href, { headers: { accept: 'text/html' } })
    if (!response.ok) return undefined
    const html = await response.text()
    panelCache.set(href, html)
    return html
  } catch {
    return undefined
  }
}

const bindTabs = (nav: HTMLElement, panel: HTMLElement) => {
  const target: AnimeTabTarget = {
    malId: Number(nav.dataset.malId),
    slug: nav.dataset.slug ?? '',
  }
  let current = panel.dataset.tab as AnimeDetailTab
  let request = 0
  const indicator = bindTabIndicator(nav)
  panelCache.set(
    buildAnimeTabPartialHref({ ...target, tab: current }),
    panel.innerHTML
  )

  const markActive = (tab: AnimeDetailTab) => {
    for (const link of nav.querySelectorAll<HTMLElement>('[data-anime-tab]')) {
      if (link.dataset.animeTab === tab)
        link.setAttribute('aria-current', 'page')
      else link.removeAttribute('aria-current')
    }
    indicator.update()
  }

  const focusHeading = () => {
    const heading = panel.querySelector<HTMLElement>('h2') ?? panel
    heading.tabIndex = -1
    heading.focus({ preventScroll: true })
    // A "View all" deep in Overview: bring the new tab's top into view.
    if (nav.getBoundingClientRect().top < 0) {
      const behavior = isMotionReduced() ? 'auto' : 'smooth'
      nav.scrollIntoView({ block: 'start', behavior })
    }
  }

  const applyPanel = (tab: AnimeDetailTab, html: string) => {
    panel.innerHTML = html
    panel.dataset.tab = tab
    slidePanel(nav, panel, current, tab)
    current = tab
    markActive(tab)
    focusHeading()
    const detail: AnimeTabSwappedDetail = { tab, panel }
    document.dispatchEvent(new CustomEvent(ANIME_TAB_SWAPPED_EVENT, { detail }))
  }

  const show = async (tab: AnimeDetailTab) => {
    // The timeline order (`?order=story`) rides along between tabs.
    const query = new URLSearchParams(window.location.search).get('order')
    const suffix = query === 'story' ? '?order=story' : ''
    const pageHref = buildAnimeTabHref({ ...target, tab }) + suffix
    const id = ++request
    panel.setAttribute('aria-busy', 'true')
    const html = await fetchPanel(
      buildAnimeTabPartialHref({ ...target, tab }) + suffix
    )
    if (id !== request) return
    panel.removeAttribute('aria-busy')
    if (html === undefined) {
      window.location.assign(pageHref)
      return
    }
    // Keep the ClientRouter's state shape so its later navigations work.
    const index = Number(history.state?.index ?? 0) + 1
    history.pushState({ ...history.state, index }, '', pageHref)
    applyPanel(tab, html)
  }

  const onClick = (event: MouseEvent) => {
    if (!isPlainClick(event) || !(event.target instanceof Element)) return
    const link = event.target.closest<HTMLAnchorElement>('a[href]')
    if (!link || link.hasAttribute('download')) return
    if (link.target && link.target !== '_self') return
    const url = new URL(link.href)
    if (url.origin !== window.location.origin) return
    // Links with a query (the timeline order toggle) navigate normally.
    if (url.search) return
    // In-page anchors (the ScrollTop FAB's `#app-top`) resolve to the current
    // tab's path; claiming them would only refocus the panel heading.
    if (url.hash) return
    const tab = matchAnimeTabHref(url.pathname, target)
    if (!tab) return
    event.preventDefault()
    if (tab === current) {
      focusHeading()
      return
    }
    void show(tab)
  }

  // Capture: the ClientRouter's earlier bubbling listener would navigate first.
  document.addEventListener('click', onClick, { capture: true })
  const disposeTraversal = bindTabTraversal({ target, fetchPanel, applyPanel })
  return () => {
    request++
    document.removeEventListener('click', onClick, { capture: true })
    disposeTraversal()
    indicator.dispose()
  }
}

/**
 * Wires the tab bar currently in the DOM, if any.
 *
 * @returns A disposer; call it before re-initialising on `astro:page-load`
 */
export const initAnimeTabs = (): (() => void) => {
  const nav = document.querySelector<HTMLElement>('[data-anime-tabs]')
  const panel = document.querySelector<HTMLElement>('[data-anime-tab-panel]')
  if (!nav || !panel) return () => {}
  return bindTabs(nav, panel)
}
