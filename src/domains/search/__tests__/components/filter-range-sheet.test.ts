// @vitest-environment happy-dom
/**
 * Unit tests for the filter slider and phone sheet scripts.
 *
 * @module domains/search/__tests__/components/filter-range-sheet
 */
import { initFilterRanges } from '@search/components/search-filters/range'
import { formatRangeReading } from '@search/components/search-filters/range-reading'
import { initFilterSheet } from '@search/components/search-filters/sheet'
import { describe, expect, it, vi } from 'vitest'

describe('initFilterRanges', () => {
  it('keeps the fill and reading in step, binding once', () => {
    document.body.innerHTML = `
      <div data-filter-range>
        <input type="range" min="0" max="10" value="0" />
        <output data-filter-range-reading></output>
      </div>
      <div data-filter-range><input type="range" min="0" max="4" /></div>
      <div data-filter-range></div>
    `
    initFilterRanges()
    initFilterRanges()
    const [first, second] = document.querySelectorAll<HTMLInputElement>(
      'input[type="range"]'
    )
    expect(first.dataset.bound).toBe('true')
    const listener = vi.fn()
    first.addEventListener('input', listener)
    first.value = '5'
    first.dispatchEvent(new Event('input'))
    expect(first.style.getPropertyValue('--fill')).toBe('50%')
    expect(document.querySelector('output')?.textContent).toBe(
      formatRangeReading(5)
    )
    second.value = '1'
    second.dispatchEvent(new Event('input'))
    expect(second.style.getPropertyValue('--fill')).toBe('25%')
  })
})

describe('initFilterSheet', () => {
  it('closes an open sheet once the viewport reaches the sidebar', () => {
    const query = new EventTarget()
    const matchMedia = vi.fn(() => query)
    vi.stubGlobal('matchMedia', matchMedia)
    document.body.innerHTML = '<dialog id="search-filters" open></dialog>'
    const sheet = document.getElementById('search-filters') as HTMLDialogElement
    const close = vi.fn(() => sheet.removeAttribute('open'))
    sheet.close = close
    initFilterSheet()
    initFilterSheet()
    expect(matchMedia).toHaveBeenCalledTimes(1)
    const change = (matches: boolean) =>
      query.dispatchEvent(Object.assign(new Event('change'), { matches }))
    change(false)
    expect(close).not.toHaveBeenCalled()
    change(true)
    expect(close).toHaveBeenCalledTimes(1)
    change(true)
    expect(close).toHaveBeenCalledTimes(1)
    document.body.innerHTML = '<div id="search-filters"></div>'
    expect(() => change(true)).not.toThrow()
    vi.unstubAllGlobals()
  })
})
