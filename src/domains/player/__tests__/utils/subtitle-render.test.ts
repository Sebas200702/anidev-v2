// @vitest-environment happy-dom
/**
 * Unit tests for the subtitle renderer's container-query structure.
 *
 * @module domains/player/__tests__/utils/subtitle-render
 */
import { DEFAULT_SUBTITLE_STYLE } from '@player/constants'
import { renderCues } from '@player/utils/subtitle-cues'
import { describe, expect, it } from 'vitest'

const cues = {
  stacked: [
    {
      lines: [
        [{ text: 'Hola', isItalic: false, isBold: false, isUnderline: false }],
      ],
      textAlign: 'center' as const,
      width: 100,
      left: 0,
      anchor: { edge: 'bottom' as const, offset: 0 },
    },
  ],
  placed: [],
}

describe('renderCues', () => {
  it('keeps the host as the size container and sizes the text on a child', () => {
    const host = document.createElement('div')
    renderCues(host, cues, DEFAULT_SUBTITLE_STYLE)
    expect(host.style.containerType).toBe('inline-size')
    expect(host.style.fontSize).toBe('')
    const root = host.querySelector<HTMLElement>('[data-subtitle-root]')
    // happy-dom cannot parse `max(..cqw)`, so assert on the typography that
    // moved with it: the host carries none, the root does.
    expect(host.style.fontFamily).toBe('')
    expect(host.style.color).toBe('')
    expect(root?.style.color).not.toBe('')
    expect(root?.querySelector('[data-subtitle-cue]')).not.toBeNull()
  })

  it('replaces the previous render instead of stacking roots', () => {
    const host = document.createElement('div')
    renderCues(host, cues, DEFAULT_SUBTITLE_STYLE)
    renderCues(host, cues, DEFAULT_SUBTITLE_STYLE)
    expect(host.querySelectorAll('[data-subtitle-root]')).toHaveLength(1)
  })
})
