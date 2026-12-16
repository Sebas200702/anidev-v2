// @vitest-environment happy-dom
/**
 * Unit tests for the subtitle edge on the cue renderer.
 *
 * @module domains/player/__tests__/utils/subtitle-edge-render
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_SUBTITLE_STYLE } from '@player/constants'
import { renderCues } from '@player/utils/subtitle-cues/render'
import type { LaidOutCues } from '@player/utils/subtitle-cues/types'
import type { SubtitleStyle } from '@player/types'

const cues: LaidOutCues = {
  placed: [],
  stacked: [
    {
      lines: [
        [{ text: 'Hola', isItalic: false, isBold: false, isUnderline: false }],
      ],
      textAlign: 'center',
      width: 80,
      left: 10,
      anchor: { edge: 'bottom', offset: 5 },
    },
  ],
}

const strokes: string[] = []

const draw = (style: SubtitleStyle, hasPaintOrder: boolean) => {
  vi.spyOn(document, 'defaultView', 'get').mockReturnValue({
    CSS: { supports: () => hasPaintOrder },
  } as unknown as Window & typeof globalThis)
  const host = document.createElement('div')
  renderCues(host, cues, style)
  const root = host.querySelector('[data-subtitle-root]') as HTMLElement
  return { root, box: host.querySelector('[data-subtitle-cue]') as HTMLElement }
}

beforeEach(() => {
  strokes.length = 0
  const original = CSSStyleDeclaration.prototype.setProperty
  vi.spyOn(CSSStyleDeclaration.prototype, 'setProperty').mockImplementation(
    function (this: CSSStyleDeclaration, name, value, priority) {
      if (name === '-webkit-text-stroke') strokes.push(String(value))
      return original.call(this, name, value, priority)
    }
  )
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('renderCues edge', () => {
  it('strokes the glyphs under the fill where paint-order is supported', () => {
    const { root } = draw(
      { ...DEFAULT_SUBTITLE_STYLE, outline: 'medium' },
      true
    )
    expect(strokes).toEqual(['0.14em rgb(0 0 0)'])
    expect(root.style.getPropertyValue('paint-order')).toBe('stroke fill')
    expect(root.style.getPropertyValue('text-shadow')).toBe('none')
  })

  it('falls back to the eight-direction shadow ring without it', () => {
    const { root } = draw(
      { ...DEFAULT_SUBTITLE_STYLE, outline: 'medium' },
      false
    )
    expect(strokes).toEqual([])
    expect(
      root.style.getPropertyValue('text-shadow').split('rgb(0 0 0)')
    ).toHaveLength(9)
  })

  it('keeps the background box independent of the edge', () => {
    const outlined = draw(
      { ...DEFAULT_SUBTITLE_STYLE, backgroundOpacity: 0 },
      true
    )
    expect(outlined.box.style.backgroundColor).toContain('0')
    const plain = draw({ ...DEFAULT_SUBTITLE_STYLE, outline: 'none' }, true)
    expect(plain.root.style.getPropertyValue('-webkit-text-stroke')).toBe('')
    expect(plain.root.style.getPropertyValue('text-shadow')).toBe('none')
  })
})
