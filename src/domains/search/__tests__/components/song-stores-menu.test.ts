// @vitest-environment happy-dom
/**
 * The store menu of a song opens in the top layer, placed beside its button
 * and inside the viewport.
 *
 * @module domains/search/__tests__/components/song-stores-menu
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  initStoreMenus,
  placeStoreMenu,
} from '@search/components/song-parts/stores-menu-script'

const size = { width: 190, height: 180 }
const box = (left: number, top: number) => ({
  left,
  top,
  right: left + 44,
  bottom: top + 44,
})

describe('placeStoreMenu', () => {
  const viewport = { width: 360, height: 800 }

  it('opens above its button, aligned to the right edge of it', () => {
    expect(placeStoreMenu(box(280, 500), size, viewport)).toEqual({
      left: 134,
      top: 314,
    })
  })

  it('stays inside the viewport beside a button near the left edge', () => {
    expect(placeStoreMenu(box(110, 500), size, viewport).left).toBe(8)
  })

  it('opens below a button with no room above', () => {
    expect(placeStoreMenu(box(280, 60), size, viewport).top).toBe(110)
  })
})

describe('initStoreMenus', () => {
  let dispose: () => void
  const button = () => document.querySelector('button') as HTMLButtonElement
  const menu = () => document.querySelector('[popover]') as HTMLElement
  const fire = (type: string, newState: string) =>
    menu().dispatchEvent(Object.assign(new Event(type), { newState }))

  beforeEach(() => {
    document.body.innerHTML =
      '<span><button popovertarget="m" aria-expanded="false"></button>' +
      '<div id="m" popover="auto" data-song-stores-menu></div></span>'
    button().getBoundingClientRect = () => box(280, 500) as DOMRect
    Object.defineProperty(menu(), 'offsetWidth', { value: size.width })
    Object.defineProperty(menu(), 'offsetHeight', { value: size.height })
    dispose = initStoreMenus()
  })
  afterEach(() => dispose())

  it('places the menu as it opens and says so on the button', () => {
    fire('beforetoggle', 'open')
    fire('toggle', 'open')

    expect(menu().style.top).toBe('314px')
    expect(menu().style.visibility).toBe('')
    expect(button().getAttribute('aria-expanded')).toBe('true')

    fire('toggle', 'closed')
    expect(button().getAttribute('aria-expanded')).toBe('false')
  })
})

describe('SongStoresMenu', () => {
  const astro = readFileSync(
    join(
      process.cwd(),
      'src/domains/search/components/song-parts/song-stores-menu.astro'
    ),
    'utf8'
  )

  it('is a top layer popover as wide as its longest store name', () => {
    expect(astro).toContain('popover="auto"')
    expect(astro).toContain('popovertarget={id}')
    expect(astro).toContain('w-max')
    expect(astro).toContain('whitespace-nowrap')
    expect(astro).not.toContain('<details')
  })
})
