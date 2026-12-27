import { describe, expect, it } from 'vitest'
import {
  isStaleMediaRevision,
  MEDIA_REVISION,
  toStoredMediaUrl,
  withMediaRevision,
} from '@utils/media-revision'

describe('media revision', () => {
  it('appends the revision, keeping an existing query', () => {
    expect(withMediaRevision('/media/anime/1/poster')).toBe(
      `/media/anime/1/poster?r=${MEDIA_REVISION}`
    )
    expect(withMediaRevision('/media/anime/1/poster?w=96')).toBe(
      `/media/anime/1/poster?w=96&r=${MEDIA_REVISION}`
    )
  })

  it('is stale only when a different revision is asked for', () => {
    expect(isStaleMediaRevision(undefined)).toBe(false)
    expect(isStaleMediaRevision(MEDIA_REVISION)).toBe(false)
    expect(isStaleMediaRevision('999')).toBe(true)
  })
})

describe('toStoredMediaUrl', () => {
  it.each([
    ['/media/anime/1/banner?r=2', '/media/anime/1/banner'],
    [
      '/media/anime/1/poster/large/2?source=a&v=x1&r=2&e=1z',
      '/media/anime/1/poster/large/2?source=a',
    ],
    [
      'https://app.dev/media/character/4/poster?r=2&on=light',
      'https://app.dev/media/character/4/poster?on=light',
    ],
    ['https://cdn.example/a.jpg?v=3', 'https://cdn.example/a.jpg?v=3'],
    ['/media/anime/1/banner', '/media/anime/1/banner'],
    ['blob:abc', 'blob:abc'],
  ])('keeps %s as %s', (url, stored) => {
    expect(toStoredMediaUrl(url)).toBe(stored)
  })
})
