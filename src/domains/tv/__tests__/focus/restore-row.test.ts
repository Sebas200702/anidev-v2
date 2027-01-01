// @vitest-environment happy-dom
import { restoreRow, saveRow } from '@tv/focus/restore'
import { beforeEach, describe, expect, it } from 'vitest'

describe('focus after choosing a filter', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <nav data-tv-zone="row" aria-label="Genre">
        <a href="/a" data-astro-history="replace">A</a>
        <a href="/b" data-astro-history="replace" aria-current="true">B</a>
      </nav><a id="other" href="/c">C</a>`
  })

  it('lands on the choice of the same row, once', () => {
    saveRow(document.querySelector('a'))
    expect(restoreRow()).toBe(true)
    expect(document.activeElement?.textContent).toBe('B')
    expect(restoreRow()).toBe(false)
  })

  it('leaves any other link to the page', () => {
    saveRow(document.querySelector('#other'))
    expect(restoreRow()).toBe(false)
  })
})
