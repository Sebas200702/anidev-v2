// @vitest-environment happy-dom
import { drawPreview } from '@settings/components/settings-preview/script'
import { buildCurvePath } from '@settings/components/settings-preview/draw-sound'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { installEnumerableStorage } from '@settings/__tests__/support/enumerable-storage'

vi.mock('@config/env')

let storage: Storage
const draw = () => {
  document.body.innerHTML = `<div data-settings-preview><svg><path data-preview-curve></path></svg>
    <p data-preview-eq-text></p></div>`
  drawPreview()
  return {
    path:
      document.querySelector('[data-preview-curve]')?.getAttribute('d') ?? '',
    text: document.querySelector('[data-preview-eq-text]')?.textContent,
  }
}

beforeEach(() => {
  storage = installEnumerableStorage()
})
afterEach(() => {
  document.body.innerHTML = ''
  vi.unstubAllGlobals()
})

describe('buildCurvePath', () => {
  it('goes from the left edge to the right one, up for a boost', () => {
    expect(buildCurvePath([0, 0])).toBe('M0.0 60.0L320.0 60.0')
    const [, high] = /M0\.0 ([\d.]+)/.exec(buildCurvePath([9, 0])) ?? []
    expect(Number(high)).toBeLessThan(60)
  })

  it('stops at the edges of the drawing', () => {
    expect(buildCurvePath([100, -100])).toBe('M0.0 4.0L320.0 116.0')
  })
})

describe('the sound preview', () => {
  it('draws a flat line and says so by default', () => {
    const { path, text } = draw()
    expect(path.startsWith('M0.0 60.0')).toBe(true)
    expect(text).toBe('Flat · preamp 0 dB')
  })

  it('draws the profile and the preamp that are stored', () => {
    storage.setItem(
      'anidev:player:prefs',
      JSON.stringify({ audio: { profile: 'bass', preamp: 3 } })
    )
    const { path, text } = draw()
    expect(text).toBe('Bass boost · preamp +3 dB')
    const first = Number(/M0\.0 ([\d.]+)/.exec(path)?.[1])
    expect(first).toBeLessThan(60)
  })

  it('shows a negative preamp as it is', () => {
    storage.setItem(
      'anidev:player:prefs',
      JSON.stringify({ audio: { preamp: -2 } })
    )
    expect(draw().text).toBe('Flat · preamp -2 dB')
  })
})
