// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest'
import { onPick } from '@news/components/review-screen/picks'

const HTML = `
  <div id="review-art" data-art-entry="anime:1"></div>
  <input type="radio" name="opening" value="">
  <input type="radio" name="opening" value="5" checked>
  <input type="checkbox" name="inline" value="6" checked>
  <input type="radio" name="entry" value="anime:1">
  <input type="radio" name="entry" value="anime:2">
  <input type="radio" name="entry" value="" checked>
  <fieldset data-art-options></fieldset>
  <section data-catalog-section></section>
  <p data-art-later hidden></p>
`

describe('choosing the entry', () => {
  const form = document.createElement('form')
  const find = <T extends HTMLElement = HTMLInputElement>(q: string) =>
    form.querySelector(q) as T
  const pick = (value: string) => {
    const radio = find(`[name="entry"][value="${value}"]`)
    radio.checked = true
    onPick(form, radio)
  }
  const chosen = () =>
    [...form.querySelectorAll<HTMLInputElement>('[name="inline"]:checked')]
      .concat(find<HTMLInputElement>('[name="opening"]:checked'))
      .map((box) => box.value)

  beforeEach(() => {
    form.innerHTML = HTML
  })

  it('keeps the artwork when it is the entry the artwork is of', () => {
    find('[name="inline"]').checked = false
    pick('anime:1')
    expect(chosen()).toEqual(['5'])
    expect(find<HTMLElement>('[data-art-options]').hidden).toBe(false)
  })

  it('drops it for another entry and brings it back', () => {
    pick('anime:2')
    expect(chosen()).toEqual([''])
    expect(find<HTMLElement>('[data-catalog-section]').hidden).toBe(true)
    pick('anime:1')
    expect(chosen()).toEqual(['6', '5'])
    expect(find<HTMLElement>('[data-art-later]').hidden).toBe(true)
  })
})
