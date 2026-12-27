import { describe, expect, it } from 'vitest'
import {
  isStaleMediaRevision,
  MEDIA_REVISION,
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
