/**
 * Manga reader keyboard: navigation, fit, tray, immersive, menu and zoom keys.
 *
 * @module domains/player/__tests__/components/manga-reader-keys
 */
import { handleReaderKey } from '@player/components/MangaReader/use-reader-keys'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const m = vi.hoisted(() => ({
  controls: {
    next: vi.fn(),
    previous: vi.fn(),
    setFit: vi.fn(),
    toggleTray: vi.fn(),
    setMenu: vi.fn(),
    setZoom: vi.fn(),
  },
  state: { reading: { direction: 'ltr' }, zoom: 1 },
  toggleImmersive: vi.fn(),
  resolveNavKey: vi.fn(),
}))
vi.mock('@player/services/manga-session', () => ({
  getMangaSession: () => ({
    controls: m.controls,
    store: { getState: () => m.state },
  }),
}))
vi.mock('@player/utils/manga-view', () => ({
  resolveNavKey: m.resolveNavKey,
}))
vi.mock('@player/components/MangaReader/immersive', () => ({
  toggleImmersive: m.toggleImmersive,
}))

const press = (key: string, init: Record<string, boolean> = {}) => {
  const preventDefault = vi.fn()
  handleReaderKey({
    key,
    shiftKey: false,
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    ...init,
    preventDefault,
  } as never)
  return preventDefault
}

beforeEach(() => {
  vi.clearAllMocks()
  m.state.zoom = 1
  m.resolveNavKey.mockReturnValue(undefined)
})

describe('handleReaderKey', () => {
  it('runs the navigation action of a nav key', () => {
    m.resolveNavKey.mockReturnValue('next')
    const prevented = press('ArrowRight', { shiftKey: true })
    expect(m.resolveNavKey).toHaveBeenCalledWith('ArrowRight', true, 'ltr')
    expect(m.controls.next).toHaveBeenCalledOnce()
    expect(prevented).toHaveBeenCalled()
  })

  it.each([
    ['w', 'width'],
    ['H', 'height'],
    ['1', 'original'],
  ])('%s sets the %s fit', (key, fit) => {
    press(key)
    expect(m.controls.setFit).toHaveBeenCalledWith(fit)
  })

  it('t toggles the tray, f toggles immersive, Escape closes the menu', () => {
    press('t')
    press('F')
    press('Escape')
    expect(m.controls.toggleTray).toHaveBeenCalledOnce()
    expect(m.toggleImmersive).toHaveBeenCalledOnce()
    expect(m.controls.setMenu).toHaveBeenCalledWith(null)
  })

  it('+ and = zoom in by half a step', () => {
    m.state.zoom = 2
    press('+')
    press('=')
    expect(m.controls.setZoom.mock.calls).toEqual([[2.5], [2.5]])
  })

  it('- zooms out but never below 1', () => {
    m.state.zoom = 2
    press('-')
    expect(m.controls.setZoom).toHaveBeenLastCalledWith(1.5)
    m.state.zoom = 1
    press('-')
    expect(m.controls.setZoom).toHaveBeenLastCalledWith(1)
  })

  it('leaves unknown keys alone', () => {
    const prevented = press('q')
    expect(prevented).not.toHaveBeenCalled()
  })

  it.each([['ctrlKey'], ['metaKey'], ['altKey']])(
    'ignores the chord with %s held',
    (modifier) => {
      const prevented = press('t', { [modifier]: true })
      expect(m.controls.toggleTray).not.toHaveBeenCalled()
      expect(prevented).not.toHaveBeenCalled()
    }
  )
})
