/**
 * Places the docked media layer in document coordinates and lets the browser
 * move it with the page.
 *
 * @module domains/player/components/MediaShell/scroll-link
 * @remarks
 * The page scrolls inside `#app`, not the window, and the layer lives outside
 * it so the media element is never re-parented. Following that scroll from
 * JS always lags a frame behind the compositor. Instead the layer is driven by
 * `#app`'s named scroll timeline (`--scrollApp`, hoisted with
 * `timeline-scope` on `body`): JS only publishes where the dock sits in
 * document coordinates and how far the page can scroll, and a CSS animation
 * moves the layer by exactly that scroll distance, on the compositor, with no
 * lag. JS runs again only when the layout changes.
 */

/** Values published as CSS variables on the layer. */
export interface ScrollLink {
  x: string
  y: string
  width: string
  height: string
  scrollMax: string
}

/** The scroll container's geometry. */
export interface ScrollerBox {
  scrollTop: number
  scrollLeft: number
  scrollHeight: number
  clientHeight: number
}

/** Pure mapping from the dock's viewport rect to document coordinates. */
export const computeScrollLink = (
  rect: Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>,
  scroller: ScrollerBox
): ScrollLink => ({
  x: `${rect.left + scroller.scrollLeft}px`,
  y: `${rect.top + scroller.scrollTop}px`,
  width: `${rect.width}px`,
  height: `${rect.height}px`,
  scrollMax: `${Math.max(0, scroller.scrollHeight - scroller.clientHeight)}px`,
})

/**
 * Whether the browser can drive an animation from a hoisted scroll timeline.
 *
 * @remarks
 * `utilities.css` declares the animation as longhands so the minifier cannot
 * fold the timeline into a shorthand some engines reject.
 */
export const isScrollLinkSupported = (): boolean =>
  typeof CSS !== 'undefined' &&
  CSS.supports('animation-timeline: scroll()') &&
  CSS.supports('timeline-scope: --a')

const VARS = {
  x: '--layer-x',
  y: '--layer-y',
  width: '--layer-w',
  height: '--layer-h',
  scrollMax: '--layer-scroll-max',
} as const

/** Publishes `link` on `layer` (only the values that changed) and turns the CSS animation on. */
export const applyScrollLink = (layer: HTMLElement, link: ScrollLink): void => {
  for (const key of Object.keys(VARS) as (keyof typeof VARS)[]) {
    if (layer.style.getPropertyValue(VARS[key]) !== link[key])
      layer.style.setProperty(VARS[key], link[key])
  }
  layer.style.width = link.width
  layer.style.height = link.height
  layer.dataset.scrollLinked ??= ''
}

/** Back to JS placement. */
export const clearScrollLink = (layer: HTMLElement): void => {
  delete layer.dataset.scrollLinked
}

/** Links `layer` to `target`'s box inside `scroller`. */
export const linkToTarget = (
  layer: HTMLElement,
  target: HTMLElement,
  scroller: HTMLElement
): void =>
  applyScrollLink(
    layer,
    computeScrollLink(target.getBoundingClientRect(), scroller)
  )
