// @vitest-environment happy-dom
/**
 * Unit tests for the season's year picker.
 *
 * @module domains/anime/__tests__/components/calendar-year-picker
 */
import { bindYearPicker } from '@anime/components/calendar-season/client/year-picker'
import { groupByDecade } from '@anime/components/calendar-season/helpers'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

let unbind: (() => void) | undefined
const picker = () => document.querySelector('details') as HTMLDetailsElement
const summary = () => document.querySelector('summary') as HTMLElement
const press = (selector: string) =>
  document
    .querySelector(selector)
    ?.dispatchEvent(new Event('pointerdown', { bubbles: true }))
const key = (name: string) =>
  document.body.dispatchEvent(
    new KeyboardEvent('keydown', { key: name, bubbles: true })
  )
const size = (selector: string, values: Record<string, number>) => {
  const element = document.querySelector(selector) as HTMLElement
  for (const [name, value] of Object.entries(values)) {
    Object.defineProperty(element, name, { value, configurable: true })
  }
}

beforeEach(() => {
  document.body.innerHTML = `
    <details data-year-picker open><summary>1998</summary>
      <div data-year-panel><a aria-current="true" href="#1998">1998</a></div>
    </details>
    <button id="outside">x</button>`
  unbind = bindYearPicker(document.body)
})
afterEach(() => unbind?.())

describe('groupByDecade', () => {
  it('keeps the order and splits at each decade', () => {
    expect(groupByDecade([2021, 2020, 2019, 2010, 2009])).toEqual([
      { decade: 2020, years: [2021, 2020] },
      { decade: 2010, years: [2019, 2010] },
      { decade: 2000, years: [2009] },
    ])
  })
})

describe('bindYearPicker', () => {
  it('closes on a press outside', () => {
    press('#outside')
    expect(picker().open).toBe(false)
  })

  it('stays open on a press inside', () => {
    press('a')
    expect(picker().open).toBe(true)
  })

  it('closes on Escape and returns focus to the summary', () => {
    key('Escape')
    expect(picker().open).toBe(false)
    expect(document.activeElement).toBe(summary())
  })

  it('leaves other keys alone', () => {
    key('Enter')
    expect(picker().open).toBe(true)
  })

  it('centres the selected year when it opens, scrolling the panel', () => {
    size('[data-year-panel]', { clientHeight: 300 })
    size('a', { offsetTop: 900, offsetHeight: 44 })
    picker().dispatchEvent(new Event('toggle'))
    const panel = document.querySelector('[data-year-panel]')
    expect(panel?.scrollTop).toBe(772)
  })

  it('does nothing after unbind', () => {
    unbind?.()
    press('#outside')
    key('Escape')
    expect(picker().open).toBe(true)
  })
})
