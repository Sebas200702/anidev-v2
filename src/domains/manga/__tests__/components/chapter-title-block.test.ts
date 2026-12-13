import { describe, expect, it } from 'vitest'
import { buildChapterEyebrow } from '../../components/chapter-title-block/helpers'

describe('buildChapterEyebrow', () => {
  it('includes the total when the chapter list is known', () => {
    expect(buildChapterEyebrow(118, 147)).toBe('Manga · Chapter 118 of 147')
  })

  it('omits the total when it is unknown or empty', () => {
    expect(buildChapterEyebrow(118)).toBe('Manga · Chapter 118')
    expect(buildChapterEyebrow(118, 0)).toBe('Manga · Chapter 118')
  })
})
