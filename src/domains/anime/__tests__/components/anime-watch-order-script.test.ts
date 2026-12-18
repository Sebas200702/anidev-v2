// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@utils/reduced-motion', () => ({ isMotionReduced: vi.fn() }))

import { initWatchOrderLink } from '@anime/components/anime-watch-order/script'
import { isMotionReduced } from '@utils/reduced-motion'

const scrollIntoView = vi.fn()
let dispose: (() => void) | undefined
const click = (selector: string) => {
  const event = new MouseEvent('click', { bubbles: true, cancelable: true })
  document.querySelector(selector)?.dispatchEvent(event)
  return event
}

beforeEach(() => {
  vi.clearAllMocks()
  HTMLElement.prototype.scrollIntoView = scrollIntoView
  document.body.innerHTML = `
    <a data-watch-order-link href="#watch-order">Order</a>
    <a data-watch-order-link href="#missing">Missing</a>
    <button id="other">x</button>
    <section id="watch-order"><h2>Watch order</h2></section>`
  dispose = initWatchOrderLink()
})
afterEach(() => dispose?.())

describe('initWatchOrderLink', () => {
  it('scrolls smoothly and focuses the heading', () => {
    vi.mocked(isMotionReduced).mockReturnValue(false)
    const event = click('[href="#watch-order"]')
    expect(event.defaultPrevented).toBe(true)
    expect(scrollIntoView).toHaveBeenCalledWith({
      block: 'start',
      behavior: 'smooth',
    })
    const heading = document.querySelector('h2') as HTMLElement
    expect(heading.tabIndex).toBe(-1)
    expect(document.activeElement).toBe(heading)
  })

  it('does not animate when motion is reduced', () => {
    vi.mocked(isMotionReduced).mockReturnValue(true)
    click('[href="#watch-order"]')
    expect(scrollIntoView).toHaveBeenCalledWith({
      block: 'start',
      behavior: 'auto',
    })
  })

  it('focuses the section itself when it has no heading', () => {
    document.querySelector('h2')?.remove()
    click('[href="#watch-order"]')
    expect(document.activeElement).toBe(document.getElementById('watch-order'))
  })

  it('leaves the link alone when its target is missing', () => {
    const event = click('[href="#missing"]')
    expect(event.defaultPrevented).toBe(false)
    expect(scrollIntoView).not.toHaveBeenCalled()
  })

  it('ignores clicks elsewhere', () => {
    const event = click('#other')
    expect(event.defaultPrevented).toBe(false)
  })

  it('stops listening after dispose', () => {
    dispose?.()
    dispose = undefined
    click('[href="#watch-order"]')
    expect(scrollIntoView).not.toHaveBeenCalled()
  })
})
