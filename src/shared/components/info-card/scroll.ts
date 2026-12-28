/**
 * Scroll state of the information card.
 *
 * @module shared/components/info-card/scroll
 */

interface Box {
  toggleAttribute: (name: string, force: boolean) => unknown
}

interface Scroller {
  scrollHeight: number
  clientHeight: number
  scrollTop: number
  tabIndex: number
}

/**
 * Marks the box `data-cut` while content is left below (the fade) and keeps
 * the scroller a tab stop only when it scrolls.
 */
export const syncScroller = (box: Box, scroller: Scroller): void => {
  const hidden = scroller.scrollHeight - scroller.clientHeight
  box.toggleAttribute('data-cut', hidden - scroller.scrollTop > 1)
  scroller.tabIndex = hidden > 1 ? 0 : -1
}
