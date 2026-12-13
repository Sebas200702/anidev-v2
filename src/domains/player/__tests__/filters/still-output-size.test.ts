import { describe, expect, it } from 'vitest'
import { planStillOutput } from '@player/filters/output-size'

const page = { width: 1200, height: 1739 }
const box = { width: 448, height: 704 }

describe('planStillOutput', () => {
  it('sizes a fixed preset by the page height and keeps the aspect', () => {
    expect(
      planStillOutput({ source: page, container: box, dpr: 1, output: 2160 })
    ).toEqual({ width: 1491, height: 2160 })
  })

  it('never renders below the source when the preset is smaller', () => {
    expect(
      planStillOutput({ source: page, container: box, dpr: 1, output: 720 })
    ).toEqual({ width: 1200, height: 1739 })
  })

  it('sizes a tall strip by its width instead of crushing it', () => {
    const size = planStillOutput({
      source: { width: 800, height: 12000 },
      container: box,
      dpr: 1,
      output: 2160,
    })
    expect(size).toEqual({ width: 1080, height: 16200 })
  })

  it('auto fits the box in device pixels but never below the source', () => {
    expect(
      planStillOutput({ source: page, container: box, dpr: 1, output: 'auto' })
    ).toEqual({ width: 1200, height: 1739 })
    expect(
      planStillOutput({
        source: { width: 600, height: 870 },
        container: { width: 1200, height: 1740 },
        dpr: 1,
        output: 'auto',
      })
    ).toEqual({ width: 1200, height: 1740 })
  })

  it('shrinks the scale to the largest side the GPU and WebP allow', () => {
    const size = planStillOutput({
      source: { width: 800, height: 12000 },
      container: box,
      dpr: 1,
      output: 2160,
      maxSide: 12000,
    })
    expect(size).toEqual({ width: 800, height: 12000 })
  })

  it('returns null when even the source exceeds the largest side', () => {
    expect(
      planStillOutput({
        source: { width: 800, height: 40000 },
        container: box,
        dpr: 1,
        output: 2160,
      })
    ).toBeNull()
  })
})
