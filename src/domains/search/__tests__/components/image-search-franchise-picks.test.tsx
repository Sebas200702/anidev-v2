// @vitest-environment happy-dom
/**
 * Franchise answer (S25): the per-row picks are revealed by "Know which one
 * it is?" and still post the S19 confirm.
 *
 * @module domains/search/__tests__/components/image-search-franchise-picks
 */
import { ImageSearchFranchiseAnswer } from '@search/components/search-bar/image-search/image-search-franchise-answer'
import { imageSearchFranchiseUnsureFixture } from '@search/fixtures'
import { createElement } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'

const franchise = imageSearchFranchiseUnsureFixture.franchise
if (!franchise) throw new Error('fixture without franchise')

const mount = () => {
  const host = document.createElement('div')
  document.body.append(host)
  const root = createRoot(host)
  flushSync(() =>
    root.render(
      createElement(ImageSearchFranchiseAnswer, { franchise, token: 't' })
    )
  )
  return { host, root }
}
const toggle = (host: HTMLElement) =>
  [...host.querySelectorAll('button')].find((b) =>
    b.textContent?.includes('Know which one it is?')
  ) as HTMLButtonElement
const picks = (host: HTMLElement) =>
  [...host.querySelectorAll('button')].filter(
    (b) => b.textContent === 'This one'
  )

afterEach(() => {
  document.body.innerHTML = ''
  vi.unstubAllGlobals()
})

describe('franchise answer picks', () => {
  it('starts collapsed with no pick buttons', () => {
    const { host } = mount()
    expect(toggle(host).getAttribute('aria-expanded')).toBe('false')
    expect(picks(host)).toHaveLength(0)
  })

  it('reveals one pick per watch-order row when expanded', () => {
    const { host } = mount()
    flushSync(() => toggle(host).click())
    expect(toggle(host).getAttribute('aria-expanded')).toBe('true')
    expect(picks(host)).toHaveLength(franchise.watchOrder.length)
  })

  it('a pick posts the confirm with the entry id', async () => {
    const fetchMock = vi.fn(async () => ({ ok: true, status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    const { host } = mount()
    flushSync(() => toggle(host).click())
    flushSync(() => picks(host)[1]?.click())
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const body = JSON.parse(
      (fetchMock.mock.calls[0] as unknown as [string, { body: string }])[1].body
    )
    expect(body).toEqual({
      token: 't',
      verdict: 'confirm',
      malId: franchise.watchOrder[1]?.malId,
    })
  })
})
