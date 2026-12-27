/**
 * Work images of the people domain cards share one size bucket.
 *
 * @module domains/people/__tests__/mappers/work-image
 */
import { describe, expect, it } from 'vitest'
import { workImageUrl } from '@people/mappers/media'

describe('workImageUrl', () => {
  it('uses the large bucket for anime posters and manga covers alike', () => {
    expect(workImageUrl('anime', 9)).toBe(
      '/media/anime/9/poster/large?source=myanimelist&r=2'
    )
    expect(workImageUrl('manga', 9)).toBe('/media/manga/9/cover/large?r=2')
  })
})
