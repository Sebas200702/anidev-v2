/**
 * Keeps the active tab of a horizontally scrolling tab bar in view.
 *
 * @module shared/components/entity-page/tab-scroll
 * @remarks
 * Only the bar's `scrollLeft` changes, without animation: `scrollIntoView`
 * would also scroll the page. A bar is a `[data-tab-bar]` list whose active
 * link carries `aria-current="page"`.
 */

/** Pixels of the neighbouring tab left in view, to show the bar scrolls. */
export const TAB_PEEK = 40

/** Sizes of a bar and the place of one tab in its content, in pixels. */
export interface TabScrollInput {
  scrollLeft: number
  viewWidth: number
  contentWidth: number
  tabLeft: number
  tabWidth: number
}

/**
 * @returns The scroll position that shows the tab and {@link TAB_PEEK} of its
 * neighbours; the current one when they already show or every tab fits
 */
export const getTabScrollLeft = ({
  scrollLeft,
  viewWidth,
  contentWidth,
  tabLeft,
  tabWidth,
}: TabScrollInput): number => {
  const max = contentWidth - viewWidth
  if (max <= 0) return scrollLeft
  const start = Math.max(0, tabLeft - TAB_PEEK)
  const end = Math.min(contentWidth, tabLeft + tabWidth + TAB_PEEK)
  if (start >= scrollLeft && end <= scrollLeft + viewWidth) return scrollLeft
  // Going right never pushes the start of the tab out of view.
  const target = start < scrollLeft ? start : Math.min(start, end - viewWidth)
  return Math.min(max, target)
}

/** Scrolls one bar to its active tab. */
export const revealActiveTab = (list: HTMLElement): void => {
  const active = list.querySelector<HTMLElement>('[aria-current="page"]')
  if (!active) return
  const tab = active.getBoundingClientRect()
  list.scrollLeft = getTabScrollLeft({
    scrollLeft: list.scrollLeft,
    viewWidth: list.clientWidth,
    contentWidth: list.scrollWidth,
    tabLeft: tab.left - list.getBoundingClientRect().left + list.scrollLeft,
    tabWidth: tab.width,
  })
}

const revealTabBars = (): void => {
  for (const list of document.querySelectorAll<HTMLElement>('[data-tab-bar]'))
    revealActiveTab(list)
}

/**
 * Reveals the active tabs now, after each view transition swap (before it is
 * painted, so the bar never jumps) and once the fonts set the tab widths.
 */
export const watchTabBars = (): void => {
  revealTabBars()
  document.addEventListener('astro:after-swap', revealTabBars)
  void document.fonts.ready.then(revealTabBars)
}
