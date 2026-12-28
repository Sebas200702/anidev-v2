// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { dealCards, initAnimeCta } from '@anime/components/anime-cta/deal'

const card = (index: number) => `
  <li data-cta-card ${index > 2 ? 'hidden' : ''}>
    <input type="radio" name="pick" id="c${index}" />
    <label for="c${index}"><span data-cta-slot>${(index % 3) + 1}</span></label>
    <p>Card <span data-cta-slot>${(index % 3) + 1}</span> · tonight</p>
  </li>`

const shown = () =>
  [...document.querySelectorAll<HTMLElement>('[data-cta-card]')].filter(
    (node) => !node.hidden
  )
const ids = () => shown().map((node) => node.querySelector('input')?.id)

beforeEach(() => {
  document.body.innerHTML = `<form data-anime-cta><ul>${[0, 1, 2, 3, 4, 5, 6].map(card).join('')}</ul><button type="reset">Deal again</button></form>`
})

const click = () => document.querySelector('button')?.click()

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(new Response(null, { status: 503 }))
  )
})
afterEach(() => vi.unstubAllGlobals())

describe('dealCards', () => {
  const form = () => document.querySelector('form') as HTMLFormElement

  it('shows three cards of the pool, chosen by the random source', () => {
    dealCards(form(), () => 0)

    expect(ids()).toEqual(['c0', 'c1', 'c2'])
    dealCards(form(), () => 0.5)
    expect(ids()).toEqual(['c3', 'c4', 'c5'])
  })

  it('numbers the dealt cards one to three', () => {
    dealCards(form(), () => 0)

    for (const [index, node] of shown().entries()) {
      for (const slot of node.querySelectorAll('[data-cta-slot]')) {
        expect(slot.textContent).toBe(String(index + 1))
      }
    }
  })

  it('leaves no card turned over', () => {
    ;(document.getElementById('c0') as HTMLInputElement).checked = true

    dealCards(form(), () => 0)

    expect(document.querySelector('input:checked')).toBeNull()
  })

  it('swaps in the hand the server draws on "Deal again"', async () => {
    const dealt = [7, 8, 9].map((id) =>
      card(0).replaceAll('c0', `tonight-${id}`)
    )
    const fetch = vi.fn().mockResolvedValue(new Response(dealt.join('')))
    vi.stubGlobal('fetch', fetch)
    initAnimeCta(() => 0)

    click()

    await vi.waitFor(() =>
      expect(ids()).toEqual(['tonight-7', 'tonight-8', 'tonight-9'])
    )
    expect(fetch).toHaveBeenCalledWith('/partials/pick/anime?exclude=c0,c1,c2')
  })

  it('deals three other cards of the pool when the server fails', async () => {
    initAnimeCta(() => 0)
    const before = ids()

    click()

    await vi.waitFor(() =>
      expect(ids().some((id) => before.includes(id))).toBe(false)
    )
    expect(shown()).toHaveLength(3)
  })

  it('binds a form once', async () => {
    initAnimeCta(() => 0)
    initAnimeCta(() => 0)

    click()

    await vi.waitFor(() => expect(ids()).toEqual(['c3', 'c4', 'c5']))
  })
})
