/**
 * @module domains/media/__tests__/mappers/detect-source-x
 */
import { describe, expect, it } from 'vitest'
import { detectMediaSource } from '@media/mappers/media-assets'
import { mediaRequestSchema } from '@media/schemas/media-schema'

describe('X pictures', () => {
  it.each([
    ['https://pbs.twimg.com/profile_images/1/a.jpg', 'x'],
    ['https://netflix.com/a.jpg', 'custom'],
    ['https://cdn.example.com/x.jpg', 'custom'],
  ])('%s is %s', (src, source) => {
    expect(detectMediaSource(src)).toBe(source)
  })

  it('is a source /media accepts, next to fallback=none', () => {
    const { query } = mediaRequestSchema.parse({
      params: { path: 'staff/1/poster/large' },
      query: { source: 'x', fallback: 'none' },
    })
    expect(query).toMatchObject({ source: 'x', fallback: 'none' })
  })
})
