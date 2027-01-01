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
 * {@link bindTabTraversal}. A tab picked again from the bar returns, without
 * animation, to where it was left (`@utils/scroll-restore`).
 */
import {
  ANIME_TAB_SWAPPED_EVENT,
  type AnimeDetailTab,
  type AnimeTabSwappedDetail,
  type AnimeTabTarget,
  buildAnimeTabHref,
  buildAnimeTabPartialHref,
} from '@anime/utils/anime-detail-tab'
import { tabOfClick } from './click-target'
import { bindTabIndicator } from './indicator'
import { pageLocale } from '@shared/i18n/client'
import { localizeHref } from '@shared/i18n/path'
import { cachePanel, fetchPanel } from './panel-cache'
import { slidePanel } from './slide'
import { revealActiveTab } from '@components/entity-page/tab-scroll'
import { bindTabTraversal } from './traversal'
import {
  enterScrollEntry,
  leaveScrollEntry,
  restoreTabScroll,
} from '@utils/scroll-restore'

const bindTabs = (nav: HTMLElement, panel: HTMLElement) => {
  const target: AnimeTabTarget = {
    malId: Number(nav.dataset.malId),
    slug: nav.dataset.slug ?? '',
  }
  let current = panel.dataset.tab as AnimeDetailTab
  let request = 0
  const indicator = bindTabIndicator(nav)
  // A later page is not what the tab link opens: leave it out of the cache.
  const query = new URLSearchParams(window.location.search)
  if (!query.has('page') && query.get('order') !== 'newest')
    cachePanel(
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
    const list = nav.querySelector<HTMLElement>('[data-tab-bar]')
    if (list) revealActiveTab(list)
  }

  const focusHeading = () => {
    const heading = panel.querySelector<HTMLElement>('h2') ?? panel
    heading.tabIndex = -1
    heading.focus({ preventScroll: true })
    // A "View all" deep in Overview: bring the new tab's top into view.
    if (nav.getBoundingClientRect().top < 0) {
      nav.scrollIntoView({ block: 'start', behavior: 'instant' })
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

  const show = async (tab: AnimeDetailTab, isFromBar: boolean) => {
    // The timeline order (`?order=story`) rides along between tabs.
    const query = new URLSearchParams(window.location.search).get('order')
    const suffix = query === 'story' ? '?order=story' : ''
    const pageHref = localizeHref(
      buildAnimeTabHref({ ...target, tab }) + suffix,
      pageLocale()
    )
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
    leaveScrollEntry()
    // Keep the ClientRouter's state shape so its later navigations work.
    const index = Number(history.state?.index ?? 0) + 1
    history.pushState({ ...history.state, index }, '', pageHref)
    applyPanel(tab, html)
    enterScrollEntry()
    // Back to a tab from the bar: exactly where it was left.
    if (isFromBar) restoreTabScroll()
  }

  const onClick = (event: MouseEvent) => {
    const tab = tabOfClick(event, target)
    if (!tab) return
    event.preventDefault()
    if (tab === current) {
      focusHeading()
      return
    }
    void show(tab, nav.contains(event.target as Node))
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
