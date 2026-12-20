vi.mock('@config/env', async () => ({
  env: (await import('@shared/__tests__/helpers/test-env')).TEST_ENV,
}))

import { describe, expect, it, vi } from 'vitest'
import {
  getUserProfileSchema,
  updateUserProfileSchema,
  userListEntrySchema,
} from '@user/schemas'
import {
  pickAnimeBannerSchema,
  pickCharacterAvatarSchema,
} from '@user/schemas/profile-image-schema'

const today = new Date().toISOString().slice(0, 10)
const patch = (body: object) =>
  updateUserProfileSchema.safeParse({ params: { userId: 'u1' }, body })

describe('write schemas reject out-of-range input', () => {
  it('list entry: int32 overflow on animeId and episodesWatched', () => {
    expect(userListEntrySchema.safeParse({ animeId: 2147483648 }).success).toBe(
      false
    )
    expect(
      userListEntrySchema.safeParse({ animeId: 5, episodesWatched: 2147483648 })
        .success
    ).toBe(false)
    expect(userListEntrySchema.safeParse({ animeId: 5 }).success).toBe(true)
  })

  it('image pickers: int32 overflow', () => {
    const params = { userId: 'u1' }
    expect(
      pickCharacterAvatarSchema.safeParse({
        params,
        body: { characterId: 99999999999 },
      }).success
    ).toBe(false)
    expect(
      pickAnimeBannerSchema.safeParse({
        params,
        body: { animeId: 99999999999 },
      }).success
    ).toBe(false)
  })

  it('NUL in profile name or path id is rejected', () => {
    expect(patch({ name: 'a\u0000b' }).success).toBe(false)
    expect(
      getUserProfileSchema.safeParse({ params: { userId: '\u0000' } }).success
    ).toBe(false)
  })

  it('profile text and birthday have bounds', () => {
    expect(patch({ name: 'a'.repeat(300000) }).success).toBe(false)
    expect(patch({ lastName: 'a'.repeat(1000) }).success).toBe(false)
    expect(patch({ birthday: '2999-01-01' }).success).toBe(false)
    expect(patch({ birthday: '0001-01-01' }).success).toBe(false)
    expect(patch({ birthday: today }).success).toBe(true)
    expect(
      patch({ name: 'Ann', lastName: 'Lee', birthday: '1990-05-01' }).success
    ).toBe(true)
  })
})
