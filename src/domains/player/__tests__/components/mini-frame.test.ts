// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env')
const requestLayerSync = vi.hoisted(() => vi.fn())
vi.mock('@player/components/MediaShell/layer-sync', () => ({
  requestLayerSync,
}))

import { MINI_MARGIN_PX } from '@player/constants'
import {
  readFrame,
  savedPosition,
  savedWidth,
  savePosition,
  saveWidth,
  settleCard,
} from '@player/components/MiniPlayer/mini-frame'
import { playerStore } from '@player/stores/use-player-store/store'

const card = () => {
  const element = document.createElement('div')
  Object.defineProperty(element, 'offsetWidth', { value: 200 })
  Object.defineProperty(element, 'offsetHeight', { value: 100 })
  return element
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.clearAllMocks()
  document.body.innerHTML = ''
  vi.stubGlobal('innerWidth', 1000)
  vi.stubGlobal('innerHeight', 800)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('readFrame', () => {
  it('reads the viewport, the card and the margin without a header', () => {
    expect(readFrame(card())).toEqual({
      viewport: { width: 1000, height: 800 },
      size: { width: 200, height: 100 },
      topInset: MINI_MARGIN_PX / 2,
    })
  })

  it('adds the height of the header to the top inset', () => {
    document.body.innerHTML = '<header></header>'
    vi.spyOn(
      document.querySelector('header') as HTMLElement,
      'getBoundingClientRect'
    ).mockReturnValue({ height: 60 } as DOMRect)
    expect(readFrame(card()).topInset).toBe(60 + MINI_MARGIN_PX / 2)
  })
})

describe('settleCard', () => {
  it('moves the card, follows the layer and clears the settle flag', () => {
    const element = card()
    settleCard(element, { x: 0, y: 0 })
    expect(element.dataset.settling).toBe('')
    expect(element.style.transform).toBe(
      `translate3d(${MINI_MARGIN_PX}px, ${MINI_MARGIN_PX / 2}px, 0)`
    )
    expect(requestLayerSync).toHaveBeenCalledWith(240)
    vi.advanceTimersByTime(240)
    expect(element.dataset.settling).toBeUndefined()
  })
})

describe('saved geometry', () => {
  it('stores and reads the width', () => {
    saveWidth(333)
    expect(playerStore.getState().prefs.mini.width).toBe(333)
    expect(savedWidth()).toBe(333)
  })

  it('stores a dropped position and keeps the rest of the mini prefs', () => {
    const width = savedWidth()
    playerStore.setState((state) => ({
      prefs: { ...state.prefs, mini: { ...state.prefs.mini, place: 'free' } },
    }))
    savePosition({ x: 12, y: 34 })
    expect(playerStore.getState().prefs.mini).toMatchObject({
      x: 12,
      y: 34,
      width,
    })
    expect(savedPosition()).toEqual({ x: 12, y: 34 })
  })

  it('reads a corner as its position', () => {
    playerStore.setState((state) => ({
      prefs: {
        ...state.prefs,
        mini: { ...state.prefs.mini, place: 'top-left' },
      },
    }))
    expect(savedPosition()).toEqual({ x: 0, y: 0 })
  })
})
