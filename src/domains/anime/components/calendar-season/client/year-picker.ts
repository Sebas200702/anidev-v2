/**
 * Behaviour of the year picker on top of its `<details>`.
 *
 * @module domains/anime/components/calendar-season/client/year-picker
 */

export const bindYearPicker = (root: HTMLElement): (() => void) => {
  const picker = root.querySelector<HTMLDetailsElement>('[data-year-picker]')
  if (!picker) return () => undefined

  // `scrollIntoView` would move the page too.
  const onToggle = () => {
    const panel = picker.querySelector<HTMLElement>('[data-year-panel]')
    const selected = panel?.querySelector<HTMLElement>('[aria-current]')
    if (!picker.open || !panel || !selected) return
    panel.scrollTop =
      selected.offsetTop - (panel.clientHeight - selected.offsetHeight) / 2
  }
  const onPointerDown = (event: Event) => {
    if (!picker.contains(event.target as Node)) picker.open = false
  }
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || !picker.open) return
    picker.open = false
    picker.querySelector('summary')?.focus()
  }

  picker.addEventListener('toggle', onToggle)
  document.addEventListener('pointerdown', onPointerDown)
  document.addEventListener('keydown', onKeyDown)
  return () => {
    picker.removeEventListener('toggle', onToggle)
    document.removeEventListener('pointerdown', onPointerDown)
    document.removeEventListener('keydown', onKeyDown)
  }
}
