// @vitest-environment happy-dom
/**
 * Unit tests for the scroll-linked placement of the docked media layer.
 *
 * @module domains/player/__tests__/components/scroll-link
 */
import {
  computeScrollLink,
  isScrollLinkSupported,
} from '@player/components/MediaShell/scroll-link'
import { afterEach, describe, expect, it, vi } from 'vitest'

describe('computeScrollLink', () => {
  it('turns a viewport rect into document coordinates', () => {
    expect(
      computeScrollLink(
        { left: 32, top: 273.5, width: 910, height: 512 },
        { scrollTop: 120, scrollLeft: 0, scrollHeight: 1436, clientHeight: 700 }
      )
    ).toEqual({
      x: '32px',
      y: '393.5px',
      width: '910px',
      height: '512px',
      scrollMax: '736px',
    })
  })

  it('never reports a negative scroll range', () => {
    const link = computeScrollLink(
      { left: 0, top: 10, width: 10, height: 10 },
      { scrollTop: 0, scrollLeft: 0, scrollHeight: 500, clientHeight: 700 }
    )
    expect(link.scrollMax).toBe('0px')
  })
})

describe('isScrollLinkSupported', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('needs scroll-driven animations and timeline scoping', () => {
    vi.stubGlobal('CSS', {
      supports: (rule: string) => rule.includes('timeline'),
    })
    expect(isScrollLinkSupported()).toBe(true)
    vi.stubGlobal('CSS', { supports: () => false })
    expect(isScrollLinkSupported()).toBe(false)
  })
})
