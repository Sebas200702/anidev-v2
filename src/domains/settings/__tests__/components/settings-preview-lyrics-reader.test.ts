// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { installEnumerableStorage } from '@settings/__tests__/support/enumerable-storage'

vi.mock('@config/env')

import { drawPreview } from '@settings/components/settings-preview/script'

let storage: Storage
const store = (key: string, value: unknown) =>
  storage.setItem(key, JSON.stringify(value))
const el = (name: string) =>
  document.querySelector(`[data-preview-${name}]`) as HTMLElement

beforeEach(() => {
  storage = installEnumerableStorage()
})
afterEach(() => {
  document.body.innerHTML = ''
})

describe('lyrics preview', () => {
  const html = `<div data-settings-preview>
    <div data-preview-lyrics>
      <p data-preview-lines>
        <span data-preview-layer="original">a</span>
        <span data-preview-layer="romaji">b</span>
        <span data-preview-layer="es">c</span>
      </p>
      <p data-preview-no-lyrics hidden>none</p>
      <i data-preview-backdrop></i>
    </div></div>`

  it('shows the layers the viewer chose and the backdrop strength', () => {
    document.body.innerHTML = html
    store('anidev:player:lyrics-prefs', {
      layers: ['original', 'es'],
      style: { background: 'subtle' },
    })
    drawPreview()
    const layer = (id: string) =>
      document.querySelector<HTMLElement>(`[data-preview-layer=${id}]`)
    expect(layer('original')?.hidden).toBe(false)
    expect(layer('romaji')?.hidden).toBe(true)
    expect(layer('es')?.hidden).toBe(false)
    expect(el('backdrop').style.opacity).toBe('0.25')
    expect(el('lines').hasAttribute('hidden')).toBe(false)
    expect(el('no-lyrics').hasAttribute('hidden')).toBe(true)
  })

  it('shows the empty note when lyrics are hidden', () => {
    document.body.innerHTML = html
    store('anidev:player:lyrics-prefs', {
      isVisible: false,
      style: { background: 'off' },
    })
    drawPreview()
    expect(el('lines').hasAttribute('hidden')).toBe(true)
    expect(el('no-lyrics').hasAttribute('hidden')).toBe(false)
    expect(el('backdrop').style.opacity).toBe('0')
  })

  it('applies the default look without stored preferences', () => {
    document.body.innerHTML = html
    drawPreview()
    expect(el('backdrop').style.opacity).toBe('0.6')
  })
})

describe('reader preview', () => {
  const html = `<div data-settings-preview>
    <div data-preview-reader>
      <b data-preview-turn="rtl"></b><b data-preview-turn="ltr"></b>
      <b data-preview-turn="vertical"></b>
      <div data-preview-pages><i></i><i></i></div>
    </div></div>`
  const flow = () => ({
    visible: [...document.querySelectorAll<HTMLElement>('[data-preview-turn]')]
      .filter((arrow) => !arrow.hidden)
      .map((arrow) => arrow.dataset.previewTurn),
    pages: el('pages'),
  })

  it('draws a double page spread read right to left', () => {
    document.body.innerHTML = html
    store('anidev:manga:reader-prefs', {
      reading: { mode: 'double', direction: 'rtl' },
    })
    drawPreview()
    const { visible, pages } = flow()
    expect(visible).toEqual(['rtl'])
    expect(pages.style.flexDirection).toBe('row-reverse')
    expect(pages.lastElementChild?.hasAttribute('hidden')).toBe(false)
  })

  it('draws a single page read left to right', () => {
    document.body.innerHTML = html
    store('anidev:manga:reader-prefs', {
      reading: { mode: 'single', direction: 'ltr' },
    })
    drawPreview()
    const { visible, pages } = flow()
    expect(visible).toEqual(['ltr'])
    expect(pages.style.flexDirection).toBe('row')
    expect(pages.lastElementChild?.hasAttribute('hidden')).toBe(true)
  })

  it('draws the vertical flow whatever the direction', () => {
    document.body.innerHTML = html
    store('anidev:manga:reader-prefs', {
      reading: { mode: 'vertical', direction: 'rtl' },
    })
    drawPreview()
    expect(flow().visible).toEqual(['vertical'])
    expect(flow().pages.lastElementChild?.hasAttribute('hidden')).toBe(true)
  })

  it('falls back to a single right to left page', () => {
    document.body.innerHTML = html
    drawPreview()
    expect(flow().visible).toEqual(['rtl'])
    expect(el('pages').dataset.background).toBeUndefined()
    expect(el('reader').dataset.background).toBeDefined()
  })

  it('draws nothing without the pages element', () => {
    document.body.innerHTML =
      '<div data-settings-preview><div data-preview-reader></div></div>'
    expect(() => drawPreview()).not.toThrow()
  })
})

describe('mini player preview', () => {
  const html = `<div data-settings-preview>
    <div data-preview-mini style="top: 5px"></div>
    <p data-preview-mini-note></p></div>`

  it('places the card in its corner with its width', () => {
    document.body.innerHTML = html
    store('anidev:player:prefs', {
      mini: { isEnabled: true, width: 260, place: 'top-left' },
    })
    drawPreview()
    expect(el('mini').hidden).toBe(false)
    expect(el('mini').style.width).toBe('20%')
    expect(el('mini').style.left).toBe('1rem')
    expect(el('mini').style.top).toBe('1rem')
    expect(el('mini').style.right).toBe('')
    expect(el('mini-note').hidden).toBe(true)
  })

  it('hides the card and explains what leaving does', () => {
    document.body.innerHTML = html
    store('anidev:player:prefs', {
      mini: { isEnabled: false, place: 'free', onLeave: 'sound' },
    })
    drawPreview()
    expect(el('mini').hidden).toBe(true)
    expect(el('mini').style.left).toBe('30%')
    expect(el('mini-note').hidden).toBe(false)
    expect(el('mini-note').textContent).toBe('You leave, the sound goes on')
  })

  it('says it stops when the sound does not go on', () => {
    document.body.innerHTML = html
    store('anidev:player:prefs', {
      mini: { isEnabled: false, onLeave: 'stop' },
    })
    drawPreview()
    expect(el('mini-note').textContent).toBe('You leave, it stops')
  })
})
