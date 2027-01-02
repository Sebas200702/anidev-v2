// @vitest-environment happy-dom
/** Specs of the slides of the TV home. */
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { bindTvSlides } from '@tv/components/tv-slides/script'

const slide = (id: number, hidden = '') =>
  `<div data-tv-slide ${hidden}><a href="/${id}/watch">Watch</a><a href="/${id}">Info</a></div>`
const press = (key: string) => {
  const event = new KeyboardEvent('keydown', {
    key,
    bubbles: true,
    cancelable: true,
  })
  document.activeElement?.dispatchEvent(event)
  return event.defaultPrevented
}
const focused = () => document.activeElement?.getAttribute('href')
let stop: (() => void) | undefined

beforeEach(() => {
  document.body.innerHTML = `<section data-tv-slides>${slide(1)}${slide(2, 'hidden')}</section>`
  stop = bindTvSlides()
})
afterEach(() => stop?.())

describe('bindTvSlides', () => {
  it('goes to the next one from the last button and back from the first', () => {
    document.querySelector<HTMLElement>('[href="/1"]')?.focus()
    expect(press('ArrowRight')).toBe(true)
    expect(focused()).toBe('/2/watch')
    expect(press('ArrowLeft')).toBe(true)
    expect(focused()).toBe('/1')
  })

  it('leaves the arrows alone between the buttons', () => {
    document.querySelector<HTMLElement>('[href="/1/watch"]')?.focus()
    expect(press('ArrowRight')).toBe(false)
  })
})
