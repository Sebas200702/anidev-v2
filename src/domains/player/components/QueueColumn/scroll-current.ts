/**
 * Keeps a row visible inside the queue's scroll container.
 *
 * @module domains/player/components/QueueColumn/scroll-current
 * @remarks
 * `scrollIntoView` would also scroll the page; this only moves the
 * container, the equivalent of `block: 'nearest'`.
 */

/** Scrolls `container` just enough to show `row`; smooth only if allowed. */
export const scrollRowIntoView = (
  container: HTMLElement,
  row: HTMLElement,
  isSmooth: boolean
): void => {
  const area = container.getBoundingClientRect()
  const box = row.getBoundingClientRect()
  const delta =
    box.top < area.top
      ? box.top - area.top
      : box.bottom > area.bottom
        ? box.bottom - area.bottom
        : 0
  if (delta === 0) return
  container.scrollTo({
    top: container.scrollTop + delta,
    behavior: isSmooth ? 'smooth' : 'auto',
  })
}

/** Whether the user did not ask for reduced motion. */
export const canAnimateScroll = (): boolean =>
  !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
