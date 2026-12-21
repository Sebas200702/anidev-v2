// @vitest-environment happy-dom
/**
 * Unit tests for the phone "⋯" store menu of quick-search music rows.
 *
 * @module domains/search/__tests__/components/quick-search/quick-search-store-menu
 */
import { describe, expect, it } from 'vitest'
import {
  makeStoreMenu,
  withStoreMenu,
} from '@search/components/quick-search/render/store-menu'
import type { QuickSearchRow } from '@search/utils/search-rows'

const STREAMS = [
  { provider: 'spotify', url: 'https://spotify.test/x' },
  { provider: 'tidal', url: 'https://tidal.test/x' },
  { provider: 'apple', url: 'https://apple.test/x' },
]

const toggle = (menu: HTMLElement, newState: string) => {
  const event = new Event('beforetoggle')
  Object.assign(event, { newState })
  menu.dispatchEvent(event)
}

const stubRect = (button: HTMLElement, top: number, bottom: number) => {
  button.getBoundingClientRect = () => ({ top, bottom, right: 300 }) as DOMRect
}

describe('makeStoreMenu', () => {
  it('answers nothing when no store is known', () => {
    expect(makeStoreMenu('Song', [])).toEqual([])
    expect(makeStoreMenu('Song', [STREAMS[1] as never])).toEqual([])
  })

  it('links each known store from a popover menu', () => {
    const [button, menu] = makeStoreMenu('Unravel', STREAMS)
    expect(button?.getAttribute('popovertarget')).toBe(menu?.id)
    expect(button?.getAttribute('aria-label')).toBe('Listen to Unravel on…')
    const links = [...(menu?.querySelectorAll('a') ?? [])]
    expect(links.map((link) => link.getAttribute('aria-label'))).toEqual([
      'Unravel on Spotify',
      'Unravel on Apple Music',
    ])
    expect(links[0]?.getAttribute('rel')).toBe('noopener noreferrer')
    expect(links[0]?.textContent).toBe('Listen on Spotify')
  })

  it('gives every menu its own id', () => {
    const [, first] = makeStoreMenu('A', STREAMS)
    const [, second] = makeStoreMenu('B', STREAMS)
    expect(first?.id).not.toBe(second?.id)
  })

  it('opens under the button when there is room', () => {
    const [button, menu] = makeStoreMenu('A', STREAMS) as HTMLElement[]
    stubRect(button as HTMLElement, 100, 120)
    toggle(menu as HTMLElement, 'open')
    expect(button?.getAttribute('aria-expanded')).toBe('true')
    expect(menu?.style.top).toBe('126px')
    expect(menu?.style.bottom).toBe('auto')
  })

  it('flips above the button near the bottom and tracks closing', () => {
    const [button, menu] = makeStoreMenu('A', STREAMS) as HTMLElement[]
    stubRect(button as HTMLElement, window.innerHeight - 40, window.innerHeight)
    toggle(menu as HTMLElement, 'open')
    expect(menu?.style.top).toBe('auto')
    expect(menu?.style.bottom).toBe('46px')
    toggle(menu as HTMLElement, 'closed')
    expect(button?.getAttribute('aria-expanded')).toBe('false')
  })
})

describe('withStoreMenu', () => {
  const row = { title: 'Song', streams: STREAMS } as QuickSearchRow

  const makeTrail = (withPlay: boolean) => {
    const trail = document.createElement('div')
    trail.innerHTML = `<a href="/s"></a>${
      withPlay ? '<button data-qs-play="/a.mp3"></button>' : ''
    }`
    return trail
  }

  it('hides store links on phones and puts the menu before play', () => {
    const trail = withStoreMenu(makeTrail(true), row)
    expect(trail.querySelector('a')?.classList).toContain('max-sm:hidden!')
    const last = trail.lastElementChild
    expect(last?.hasAttribute('data-qs-play')).toBe(true)
    expect(last?.previousElementSibling?.getAttribute('role')).toBe('menu')
  })

  it('appends the menu without a play button and copes with no streams', () => {
    const trail = withStoreMenu(makeTrail(false), row)
    expect(trail.lastElementChild?.getAttribute('role')).toBe('menu')
    const bare = withStoreMenu(makeTrail(false), { title: 'X' } as never)
    expect(bare.children).toHaveLength(1)
  })
})
