// @vitest-environment happy-dom
/**
 * The one view preference: which layout every list shows, and the switch that
 * sets it.
 *
 * @module shared/__tests__/components/view-switch
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  initViewSwitches,
  syncViewSwitches,
  VIEW_CHOSEN_EVENT,
} from '@components/view-switch/client'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const css = readFileSync(
  join(process.cwd(), 'src/styles/view-switch.css'),
  'utf8'
).replaceAll(/\/\*[\s\S]*?\*\//g, '')
const hidden = css.match(/([^{}]+)\{\s*display:\s*none;?\s*\}/)?.[1].trim()

const html = () => document.documentElement
const list = (start: 'grid' | 'list') => {
  document.body.innerHTML = `<section data-view-root="${start}">
    <ul data-view="grid"></ul><ul data-view="list"></ul></section>`
  return () =>
    [...document.querySelectorAll('[data-view]')]
      .filter((el) => !el.matches(hidden as string))
      .map((el) => el.getAttribute('data-view'))
}
const switchHtml = (name: string, start: 'grid' | 'list') =>
  `<view-switch>${['grid', 'list']
    .map(
      (value) =>
        `<input type="radio" data-view-radio name="${name}" value="${value}" ${value === start ? 'checked' : ''}>`
    )
    .join('')}</view-switch>`
const checked = () =>
  [...document.querySelectorAll<HTMLInputElement>('input:checked')].map(
    (input) => input.value
  )

beforeEach(() => {
  delete html().dataset.searchView
  document.body.innerHTML = ''
})

describe('the layout a list shows', () => {
  it.each(['grid', 'list'] as const)(
    'is its own default (%s) before a choice',
    (start) => {
      expect(list(start)()).toEqual([start])
    }
  )

  it.each(['grid', 'list'] as const)(
    'is the chosen one (%s) whatever the default',
    (chosen) => {
      html().dataset.searchView = chosen
      expect(list('grid')()).toEqual([chosen])
      expect(list('list')()).toEqual([chosen])
    }
  )

  it('hides the switches without scripts, so the default stays', () => {
    expect(css).toMatch(
      /@media \(scripting: none\)\s*\{\s*\[data-view-switch\]\s*\{\s*display:\s*none/
    )
  })
})

describe('the switch', () => {
  it('marks the chosen view, and its own default without one', () => {
    document.body.innerHTML = switchHtml('a', 'grid') + switchHtml('b', 'list')
    html().dataset.searchView = 'list'
    syncViewSwitches()
    expect(checked()).toEqual(['list', 'list'])
    delete html().dataset.searchView
    syncViewSwitches()
    expect(checked()).toEqual(['grid', 'list'])
  })

  it('applies a choice to the page, the other switches and the saver', () => {
    const save = vi.fn()
    document.addEventListener(VIEW_CHOSEN_EVENT, (event) =>
      save((event as CustomEvent).detail)
    )
    initViewSwitches()
    document.body.innerHTML = switchHtml('a', 'grid') + switchHtml('b', 'grid')
    document.querySelector<HTMLInputElement>('input[value="list"]')?.click()
    expect(html().dataset.searchView).toBe('list')
    expect(checked()).toEqual(['list', 'list'])
    expect(save).toHaveBeenCalledExactlyOnceWith('list')
  })

  it('follows the preference of a page or account that arrives later', () => {
    initViewSwitches()
    document.body.innerHTML = switchHtml('a', 'grid')
    html().dataset.searchView = 'list'
    document.dispatchEvent(new Event('settings:applied'))
    expect(checked()).toEqual(['list'])
  })
})
