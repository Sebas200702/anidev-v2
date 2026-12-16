import { describe, expect, it } from 'vitest'
import { clampTitle } from '@seo/utils/og-image/clamp-title'

const WIDTH = 600

describe('clampTitle', () => {
  it('keeps a short title at the largest size', () => {
    const { text, fontSize } = clampTitle('Cowboy Bebop', WIDTH)
    expect(text).toBe('Cowboy Bebop')
    expect(fontSize).toBe(84)
  })

  it('shrinks a long title', () => {
    const long = 'Mobile Suit Gundam: The Witch from Mercury Season Two'
    expect(clampTitle(long, WIDTH).fontSize).toBeLessThan(84)
  })

  it('never keeps more than three lines worth of text', () => {
    const huge = 'word '.repeat(200)
    const { text, fontSize } = clampTitle(huge, WIDTH)
    expect(text.endsWith('…')).toBe(true)
    expect(text.length).toBeLessThan(huge.length)
    expect(fontSize).toBe(46)
  })

  it('collapses whitespace and trims', () => {
    expect(
      clampTitle('  Frieren \n  Beyond   Journey’s End ', WIDTH).text
    ).toBe('Frieren Beyond Journey’s End')
  })

  it('cuts on a word boundary', () => {
    const { text } = clampTitle('supercalifragilistic '.repeat(40), WIDTH)
    expect(text).toMatch(/supercalifragilistic…$/)
  })

  it('handles an empty title', () => {
    expect(clampTitle('   ', WIDTH).text).toBe('')
  })
})
