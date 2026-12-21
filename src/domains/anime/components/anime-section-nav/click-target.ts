/**
 * Which tab, if any, a document click should swap in place.
 *
 * @module domains/anime/components/anime-section-nav/click-target
 */
import {
  type AnimeDetailTab,
  type AnimeTabTarget,
  matchAnimeTabHref,
} from '@anime/utils/anime-detail-tab'

const isPlainClick = (event: MouseEvent) =>
  !event.defaultPrevented &&
  event.button === 0 &&
  !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)

/** The tab a plain same-origin click points at, or `undefined` to let it navigate. */
export const tabOfClick = (
  event: MouseEvent,
  target: AnimeTabTarget
): AnimeDetailTab | undefined => {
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
  return matchAnimeTabHref(url.pathname, target)
}
