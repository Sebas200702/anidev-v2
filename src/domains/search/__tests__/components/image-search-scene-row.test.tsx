/**
 * Scene moment formatting (S21, S22) and the scene meta schema.
 *
 * @module domains/search/__tests__/components/image-search-scene-row
 */
import { formatSceneMoment } from '@search/components/search-bar/image-search/format'
import { imageSearchSceneMetaSchema } from '@search/schemas/image-search-schema'
import { describe, expect, it } from 'vitest'

describe('formatSceneMoment', () => {
  it('writes the episode and the m:ss time', () => {
    expect(formatSceneMoment({ episode: 5, at: 754 })).toBe('EP 5 · 12:34')
  })

  it('pads the seconds', () => {
    expect(formatSceneMoment({ episode: 12, at: 61 })).toBe('EP 12 · 1:01')
  })
})

describe('opening / ending answer (S22)', () => {
  it('writes Opening and Ending instead of episode and time', () => {
    expect(formatSceneMoment({ segment: 'op' })).toBe('Opening')
    expect(formatSceneMoment({ segment: 'ed' })).toBe('Ending')
  })

  it('the scene meta schema accepts a segment without episode or time', () => {
    expect(
      imageSearchSceneMetaSchema.safeParse({
        malId: 1,
        segment: 'ed',
        similarity: 0.9,
      }).success
    ).toBe(true)
    expect(
      imageSearchSceneMetaSchema.safeParse({
        malId: 1,
        segment: 'xx',
        similarity: 0.9,
      }).success
    ).toBe(false)
  })
})
