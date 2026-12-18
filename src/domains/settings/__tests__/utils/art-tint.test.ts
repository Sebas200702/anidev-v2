/**
 * @module domains/settings/__tests__/utils/art-tint
 */
import {
  buildTintCss,
  getArtColor,
  keepContrast,
} from '@settings/utils/art-tint'
import { describe, expect, it } from 'vitest'

type Color = [number, number, number]
/** An image of `count` pixels per colour, as the canvas gives it. */
const image = (...parts: [Color, number][]) =>
  new Uint8ClampedArray(
    parts.flatMap(([[r, g, b], count]) =>
      Array.from({ length: count }, () => [r, g, b, 255]).flat()
    )
  )
const channels = (color: string | undefined) =>
  [1, 3, 5].map((start) =>
    Number.parseInt(color?.slice(start, start + 2) ?? '0', 16)
  )

const BLUE: Color = [30, 90, 220]
const RED: Color = [220, 40, 40]
const GREY: Color = [128, 128, 128]

describe('getArtColor', () => {
  it('takes the colour the picture is mostly made of', () => {
    expect(getArtColor(image([RED, 10]))).toBe('#dc2828')
  })

  it('is blue for an image that is mostly blue with a little red', () => {
    const [r = 0, , b = 0] = channels(getArtColor(image([BLUE, 80], [RED, 20])))
    expect(b).toBeGreaterThan(r + 100)
  })

  it('picks one of two equal halves, never the purple between them', () => {
    const [r = 0, g = 0, b = 0] = channels(
      getArtColor(image([BLUE, 50], [RED, 50]))
    )
    const isBlue = b > 150 && r < 100
    const isRed = r > 150 && b < 100
    expect(isBlue || isRed).toBe(true)
    expect(g).toBeLessThan(120)
  })

  it('prefers a vivid colour to a grey that covers more', () => {
    const [r = 0, , b = 0] = channels(
      getArtColor(image([GREY, 90], [BLUE, 10]))
    )
    expect(b).toBeGreaterThan(r)
  })

  it('ignores black and white too', () => {
    expect(
      getArtColor(
        image([[0, 0, 0], 40], [[255, 255, 255], 40], [[20, 5, 5], 10])
      )
    ).toBeUndefined()
  })

  it('gives nothing for greys, transparent pixels or no pixels', () => {
    expect(getArtColor(image([GREY, 10]))).toBeUndefined()
    expect(getArtColor(new Uint8ClampedArray([220, 40, 40, 0]))).toBeUndefined()
    expect(getArtColor(new Uint8ClampedArray())).toBeUndefined()
  })
})

describe('getArtColor, most characteristic colour', () => {
  const saturation = (color: string | undefined) => {
    const [r = 0, g = 0, b = 0] = channels(color)
    return (Math.max(r, g, b) - Math.min(r, g, b)) / Math.max(r, g, b, 1)
  }
  it('prefers a small vivid red to a large dull blue-grey sky', () => {
    const SKY: Color = [150, 170, 192]
    const color = getArtColor(image([SKY, 70], [RED, 15], [[0, 0, 0], 15]))
    const [r = 0, , b = 0] = channels(color)
    expect(r).toBeGreaterThan(b + 100)
  })
  it('keeps a blue poster blue and not dull', () => {
    const [r = 0, , b = 0] = channels(
      getArtColor(image([[90, 120, 170], 80], [[40, 100, 200], 20]))
    )
    expect(b).toBeGreaterThan(r + 60)
    expect(
      saturation(getArtColor(image([[90, 120, 170], 80], [[40, 100, 200], 20])))
    ).toBeGreaterThanOrEqual(0.55)
  })
  it('lifts a dull winner to a fair saturation, keeping its hue', () => {
    const color = getArtColor(image([[160, 130, 95], 50]))
    const [r = 0, , b = 0] = channels(color)
    expect(r).toBeGreaterThan(b)
    expect(saturation(color)).toBeGreaterThanOrEqual(0.55)
  })
})

describe('keepContrast', () => {
  const lightness = (color: string) => Math.max(...channels(color))
  it('lightens a colour too dark for the dark page, keeping its hue', () => {
    const result = keepContrast('#101060', 'dark')
    expect(lightness(result)).toBeGreaterThan(lightness('#101060'))
    const [r = 0, g = 0, b = 0] = channels(result)
    expect(b).toBeGreaterThan(r)
    expect(b).toBeGreaterThan(g)
  })
  it('darkens a pale colour for the light page', () => {
    expect(lightness(keepContrast('#ffe9a0', 'light'))).toBeLessThan(
      lightness('#ffe9a0')
    )
  })
  it('leaves a colour that already reads', () => {
    expect(keepContrast('#4a89ff', 'dark')).toBe('#4a89ff')
  })
})

it('paints only the brand colours, over the theme of the page', () => {
  const css = buildTintCss('#c82828', 'dark')
  expect(css.startsWith(':root:root{')).toBe(true)
  expect(css).toContain('--color-brand-500:')
  expect(css).toContain('--color-on-brand:')
  expect(css).not.toContain('--color-neutral-950')
})
