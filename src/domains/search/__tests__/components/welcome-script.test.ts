// @vitest-environment happy-dom
/**
 * Tests for the opening carousel of the product landing.
 *
 * @module domains/search/__tests__/components/welcome-script
 */
import { initWelcomeOpening } from '@search/components/welcome/opening-script'
import { beforeEach, describe, expect, it } from 'vitest'

const slide = (index: number) =>
  `<div data-slide="${index}" ${index ? 'hidden' : ''}></div>`

const mount = () => {
  document.body.innerHTML = `
    <section data-welcome-opening>
      ${[0, 1, 2].map(slide).join('')}
      <div data-rail hidden>
        <button data-step="-1">prev</button>
        ${[0, 1, 2].map((i) => `<button data-go="${i}">${i}</button>`).join('')}
        <button data-step="1">next</button>
        <b data-next>Two</b>
      </div>
      <p data-announce></p>
    </section>`
  const root = document.querySelector('section') as HTMLElement
  initWelcomeOpening(root, ['One', 'Two', 'Three'])
  return root
}

const shown = () =>
  [...document.querySelectorAll<HTMLElement>('[data-slide]')]
    .filter((el) => !el.hidden)
    .map((el) => el.dataset.slide)
const click = (selector: string) =>
  document.querySelector<HTMLElement>(selector)?.click()
const swipe = (root: HTMLElement, from: number, to: number) => {
  root.dispatchEvent(new PointerEvent('pointerdown', { clientX: from }))
  root.dispatchEvent(new PointerEvent('pointerup', { clientX: to }))
}

describe('initWelcomeOpening', () => {
  let root: HTMLElement
  beforeEach(() => {
    root = mount()
  })

  it('shows the controls once it runs', () => {
    expect(root.querySelector<HTMLElement>('[data-rail]')?.hidden).toBe(false)
    expect(shown()).toEqual(['0'])
  })

  it('steps and wraps with the buttons, naming the next one', () => {
    click('[data-step="-1"]')
    expect(shown()).toEqual(['2'])
    expect(root.querySelector('[data-next]')?.textContent).toBe('One')
    click('[data-step="1"]')
    expect(shown()).toEqual(['0'])
  })

  it('jumps to a slide, marks it and announces it', () => {
    click('[data-go="1"]')
    expect(shown()).toEqual(['1'])
    expect(
      root.querySelector('[data-go="1"]')?.getAttribute('aria-current')
    ).toBe('true')
    expect(
      root.querySelector('[data-go="0"]')?.hasAttribute('aria-current')
    ).toBe(false)
    expect(root.querySelector('[data-announce]')?.textContent).toContain('Two')
  })

  it('moves with the arrow keys', () => {
    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }))
    expect(shown()).toEqual(['1'])
    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }))
    expect(shown()).toEqual(['0'])
  })

  it('moves with a swipe and ignores a short drag', () => {
    swipe(root, 200, 190)
    expect(shown()).toEqual(['0'])
    swipe(root, 200, 80)
    expect(shown()).toEqual(['1'])
    swipe(root, 80, 200)
    expect(shown()).toEqual(['0'])
  })
})
