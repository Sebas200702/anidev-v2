// @vitest-environment happy-dom
/**
 * Unit tests for the `#app` scroll save/restore across ClientRouter swaps.
 *
 * @module shared/__tests__/utils/scroll-restore
 */
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  entryKey,
  installScrollRestore,
  readScroll,
  saveScroll,
} from '@utils/scroll-restore'

const memory = () => {
  const map = new Map<string, string>()
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
  }
}

describe('scroll store', () => {
  it('saves and reads a position per key', () => {
    const storage = memory()
    saveScroll(storage, '1:/a', 1508.4)
    expect(readScroll(storage, '1:/a')).toBe(1508)
    expect(readScroll(storage, '2:/a')).toBeNull()
  })

  it('drops the oldest entries past the cap and survives bad JSON', () => {
    const storage = memory()
    for (let i = 0; i < 120; i++) saveScroll(storage, `${i}:/x`, 10)
    expect(readScroll(storage, '0:/x')).toBeNull()
    expect(readScroll(storage, '119:/x')).toBe(10)
    storage.setItem('anidev:scroll-positions', '{nope')
    expect(readScroll(storage, '1:/x')).toBeNull()
  })

  it('keys an entry by Astro index and path', () => {
    const url = new URL('http://x/search/anime?q=a')
    expect(entryKey({ state: { index: 3 }, url })).toBe('3:/search/anime?q=a')
    expect(entryKey({ state: null, url })).toBe('0:/search/anime?q=a')
  })
})

describe('installScrollRestore', () => {
  const storage = memory()
  const mountApp = (top = 0) => {
    document.body.innerHTML = '<div id="app"></div>'
    const app = document.getElementById('app') as HTMLElement
    app.scrollTop = top
    return app
  }
  const fire = (name: string, init: object = {}) =>
    document.dispatchEvent(Object.assign(new Event(name), init))
  const go = (index: number, path: string) =>
    history.replaceState({ index }, '', path)

  beforeAll(() => {
    go(1, '/search/anime')
    installScrollRestore(storage)
  })
  beforeEach(() => go(1, '/search/anime'))

  it('restores the saved position on traverse but starts new pages at top', () => {
    const list = mountApp(1508)
    fire('astro:before-swap', { navigationType: 'push' })
    expect(list.scrollTop).toBe(1508)

    go(2, '/anime/1')
    expect(mountApp().scrollTop).toBe(0)
    fire('astro:after-swap')
    expect(document.getElementById('app')?.scrollTop).toBe(0)
    fire('astro:page-load')

    // Back: the history entry is the list's again when the swap happens.
    mountApp(300)
    fire('astro:before-swap', { navigationType: 'traverse' })
    go(1, '/search/anime')
    const restored = mountApp()
    fire('astro:after-swap')
    expect(restored.scrollTop).toBe(1508)
  })

  it('does not restore on a fresh forward navigation to the same URL', () => {
    mountApp(40)
    fire('astro:before-swap', { navigationType: 'push' })
    go(5, '/search/anime')
    const next = mountApp()
    fire('astro:after-swap')
    expect(next.scrollTop).toBe(0)
  })
})

describe('tab return', () => {
  const storage = memory()
  const render = (top = 0) => {
    document.body.innerHTML = `
      <div id="app"><header data-header data-state="full"></header></div>
      <nav data-scroll-tabs><a id="tab" href="#">tab</a></nav>
      <a id="card" href="#">card</a>`
    const app = document.getElementById('app') as HTMLElement
    app.scrollTop = top
    return app
  }
  let index = 10
  const navigate = (path: string, source: string, top = 0) => {
    render(top)
    document.dispatchEvent(
      Object.assign(new Event('astro:before-swap'), {
        navigationType: 'push',
        to: new URL(path, location.origin),
        sourceElement: document.getElementById(source),
      })
    )
    history.replaceState({ index: ++index }, '', path)
    const app = render()
    document.dispatchEvent(new Event('astro:after-swap'))
    document.dispatchEvent(new Event('astro:page-load'))
    return app
  }

  beforeAll(() => installScrollRestore(storage))

  it('returns to where a tab was left, only through a tab link', () => {
    navigate('/search/anime', 'card')
    navigate('/search/manga', 'tab', 640)
    const jump = vi.spyOn(HTMLElement.prototype, 'scrollTo')
    const back = navigate('/search/anime', 'tab', 200)
    // `#app` is `scroll-behavior: smooth`: the return must not animate.
    expect(jump).toHaveBeenCalledWith({ top: 640, behavior: 'instant' })
    expect(back.scrollTop).toBe(640)
    const header = back.querySelector<HTMLElement>('[data-header]')
    expect(header?.dataset.state).toBe('condensed')
    expect(navigate('/search/manga', 'card', 10).scrollTop).toBe(0)
  })

  it('starts at the top on a re-tap and on a hash link', () => {
    navigate('/search/anime', 'card')
    expect(navigate('/search/anime', 'tab', 500).scrollTop).toBe(0)
    navigate('/search/manga', 'card', 500)
    expect(navigate('/search/anime#top', 'tab').scrollTop).toBe(0)
  })
})
