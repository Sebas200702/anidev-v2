/**
 * Directional slide for a swapped tab panel.
 *
 * @module domains/anime/components/anime-section-nav/slide
 * @remarks
 * Moving to a tab further right slides the new panel in from the right;
 * moving left, from the left — the same direction the underline travels.
 * Uses the Web Animations API so nothing is left on the element afterwards.
 * Skipped under `prefers-reduced-motion`.
 */
import type { AnimeDetailTab } from '@anime/utils/anime-detail-tab'
import { isMotionReduced } from '@utils/reduced-motion'

const SLIDE_OFFSET_PX = 32
const SLIDE_DURATION_MS = 280

/** Position of a tab in the bar; `-1` when it is not listed. */
const getTabIndex = (nav: HTMLElement, tab: AnimeDetailTab) =>
  [...nav.querySelectorAll<HTMLElement>('[data-anime-tab]')].findIndex(
    (link) => link.dataset.animeTab === tab
  )

/**
 * Slides `panel` in from the side of the tab it came to.
 *
 * @param nav - The `[data-anime-tabs]` element, for tab order
 * @param panel - The panel whose content was just swapped
 * @param from - Tab shown before the swap
 * @param to - Tab shown now
 */
export const slidePanel = (
  nav: HTMLElement,
  panel: HTMLElement,
  from: AnimeDetailTab,
  to: AnimeDetailTab
) => {
  if (isMotionReduced()) return
  const direction = Math.sign(getTabIndex(nav, to) - getTabIndex(nav, from))
  if (direction === 0) return
  panel.animate(
    [
      { opacity: 0, transform: `translateX(${direction * SLIDE_OFFSET_PX}px)` },
      { opacity: 1, transform: 'translateX(0)' },
    ],
    { duration: SLIDE_DURATION_MS, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
  )
}
