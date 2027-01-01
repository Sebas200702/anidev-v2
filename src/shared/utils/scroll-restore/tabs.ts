/**
 * Where each tab was left: positions keyed by URL, not by history entry.
 *
 * @module shared/utils/scroll-restore/tabs
 * @remarks
 * A tab is any link inside a `[data-scroll-tabs]` element (header and bottom
 * nav, entity tab bars, search catalogs).
 */
import { HEADER_CONDENSE_AT } from './condense'
import { readScroll, type ScrollStorage } from './store'

/** Key of a page's tab position in the store. */
export const tabKey = (url: URL | Location): string =>
  `tab:${url.pathname}${url.search}`

export const isTabLink = (element?: Element): boolean =>
  !!element?.closest('[data-scroll-tabs]')

/**
 * A link inside a `[data-scroll-keep]` element filters the page on screen:
 * same path, so the visitor stays where they are.
 */
export const isFilterLink = (to: URL, element?: Element): boolean =>
  !!element?.closest('[data-scroll-keep]') && to.pathname === location.pathname

/** Jumps `#app` to a position, header already condensed if it has to be. */
export const jumpTo = (top: number): void => {
  const app = document.getElementById('app')
  if (!app) return
  // Condense before laying out, or the header shrinking later moves the page.
  const header = app.querySelector<HTMLElement>('[data-header]')
  if (header && top > HEADER_CONDENSE_AT) header.dataset.state = 'condensed'
  // `#app` scrolls smoothly (anchors); a return has to land, not travel.
  app.scrollTo({ top, behavior: 'instant' })
}

/** Returns the page on screen to where its tab was left, if it was. */
export const restoreTabScroll = (
  storage: ScrollStorage = sessionStorage
): void => {
  const top = readScroll(storage, tabKey(location))
  if (top !== null) jumpTo(top)
}
