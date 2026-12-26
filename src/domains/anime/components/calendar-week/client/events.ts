/**
 * Day tabs and "Jump to now".
 *
 * @module domains/anime/components/calendar-week/client/events
 */

interface WeekHandlers {
  selectDay: (day: string) => void
  /** URL of the current selection. */
  url: () => string
}

export const bindWeek = (
  root: HTMLElement,
  { selectDay, url }: WeekHandlers
): (() => void) => {
  const onClick = (event: MouseEvent) => {
    const target = event.target as HTMLElement
    if (target.closest('[data-jump-now]')) {
      root.querySelector('[data-now-line]')?.scrollIntoView({ block: 'center' })
      return
    }
    // Modified clicks keep the browser's "open in new tab".
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.button) return
    const link = target.closest<HTMLElement>('[data-day-tab]')
    if (!link) return
    event.preventDefault()
    selectDay(link.dataset.dayTab ?? '')
    history.replaceState(history.state, '', url())
  }
  // Capture: the view-transition router would navigate first.
  root.addEventListener('click', onClick, true)
  return () => root.removeEventListener('click', onClick, true)
}
