/**
 * Day tabs, kind filter and "Jump to now".
 *
 * @module domains/anime/components/calendar-week/client/events
 */

interface WeekHandlers {
  selectDay: (day: string) => void
  selectKind: (kind: string) => void
  /** URL of the current selection. */
  url: () => string
}

export const bindWeek = (
  root: HTMLElement,
  { selectDay, selectKind, url }: WeekHandlers
): (() => void) => {
  const onClick = (event: MouseEvent) => {
    const target = event.target as HTMLElement
    if (target.closest('[data-jump-now]')) {
      root.querySelector('[data-now-line]')?.scrollIntoView({ block: 'center' })
      return
    }
    // Modified clicks keep the browser's "open in new tab".
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.button) return
    const link = target.closest<HTMLElement>('[data-day-tab], [data-kind-tab]')
    if (!link) return
    event.preventDefault()
    if (link.dataset.dayTab) selectDay(link.dataset.dayTab)
    else selectKind(link.dataset.kindTab ?? 'all')
    history.replaceState(history.state, '', url())
  }
  // Capture: the view-transition router would navigate first.
  root.addEventListener('click', onClick, true)
  return () => root.removeEventListener('click', onClick, true)
}
