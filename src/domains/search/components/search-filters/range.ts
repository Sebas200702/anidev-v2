/**
 * Live fill and reading of the filter sliders while dragging.
 *
 * @module domains/search/components/search-filters/range
 * @remarks
 * Progressive enhancement only: the slider submits the same value without
 * this script; it just keeps `--fill` and the `<output>` in step.
 */
import { formatRangeReading } from './range-reading'

const syncRangeReading = (input: HTMLInputElement, reading: Element | null) => {
  const min = Number(input.min)
  const max = Number(input.max)
  const value = Number(input.value)
  input.style.setProperty('--fill', `${((value - min) / (max - min)) * 100}%`)
  if (reading) reading.textContent = formatRangeReading(value)
}

/** Binds every `[data-filter-range]` slider on the page (idempotent). */
export const initFilterRanges = (): void => {
  for (const root of document.querySelectorAll('[data-filter-range]')) {
    const input = root.querySelector<HTMLInputElement>('input[type="range"]')
    if (!input || input.dataset.bound) continue
    input.dataset.bound = 'true'
    const reading = root.querySelector('[data-filter-range-reading]')
    input.addEventListener('input', () => syncRangeReading(input, reading))
  }
}
