import { describe, expect, it } from 'vitest'
import { computeOutputSize } from '@player/filters/output-size'

const source = { width: 1280, height: 720 }
const container = { width: 960, height: 540 }

describe('computeOutputSize', () => {
  it('uses device pixels of the container for auto when upscaling', () => {
    expect(
      computeOutputSize({
        source,
        container,
        dpr: 2,
        output: 'auto',
        upscale: true,
      })
    ).toEqual({ width: 1920, height: 1080 })
  })

  it('clamps auto to the source when nothing upscales', () => {
    expect(
      computeOutputSize({
        source,
        container,
        dpr: 2,
        output: 'auto',
        upscale: false,
      })
    ).toEqual({ width: 1280, height: 720 })
  })

  it('keeps the source aspect inside a mismatched container', () => {
    const size = computeOutputSize({
      source,
      container: { width: 1000, height: 1000 },
      dpr: 1,
      output: 'auto',
      upscale: true,
    })
    expect(size).toEqual({ width: 1000, height: 562 })
  })

  it('honours a fixed resolution and keeps the aspect', () => {
    expect(
      computeOutputSize({
        source,
        container: { width: 2560, height: 1440 },
        dpr: 1,
        output: 1080,
        upscale: true,
      })
    ).toEqual({ width: 1920, height: 1080 })
  })

  it('never renders a fixed resolution larger than the box shows', () => {
    expect(
      computeOutputSize({
        source,
        container,
        dpr: 2,
        output: 2160,
        upscale: true,
      })
    ).toEqual({ width: 1920, height: 1080 })
  })

  it('caps the width for very wide sources at 4K', () => {
    const size = computeOutputSize({
      source: { width: 5000, height: 1000 },
      container: { width: 5000, height: 3000 },
      dpr: 1,
      output: 2160,
      upscale: true,
    })
    expect(size.width).toBe(3840)
    expect(size.height).toBe(768)
  })

  it('returns even, non-zero sizes', () => {
    const size = computeOutputSize({
      source: { width: 0, height: 0 },
      container: { width: 0, height: 0 },
      dpr: 1,
      output: 'auto',
      upscale: false,
    })
    expect(size.width).toBeGreaterThan(0)
    expect(size.width % 2).toBe(0)
  })
})
