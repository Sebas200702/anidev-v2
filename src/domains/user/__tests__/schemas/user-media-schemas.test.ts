import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const {
  userListDeleteResponseSchema,
  userListEntrySchema,
  watchProgressMutationResponseSchema,
  watchProgressResponseSchema,
} = await import('@user/schemas')

const progress = {
  animeId: 1,
  episodeId: 2,
  episodeNumber: 3,
  progressSeconds: 10,
  durationSeconds: null,
  completed: false,
  watchedAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}
const envelope = (data: unknown) => ({ data, status: 200, meta: {} })

describe('userListEntrySchema', () => {
  it('does not inject defaults for omitted fields', () => {
    expect(userListEntrySchema.parse({ animeId: 1, score: 8 })).toEqual({
      animeId: 1,
      score: 8,
    })
  })
})

describe('userListDeleteResponseSchema', () => {
  it('accepts the not-found delete result', () => {
    const result = userListDeleteResponseSchema.safeParse(
      envelope({ removed: false, entry: null })
    )
    expect(result.success).toBe(true)
  })
})

describe('watchProgress response schemas', () => {
  it('requires episodeId, episodeNumber and watchedAt', () => {
    expect(
      watchProgressResponseSchema.safeParse(envelope([progress])).success
    ).toBe(true)
    expect(
      watchProgressMutationResponseSchema.safeParse(envelope(progress)).success
    ).toBe(true)
    const { watchedAt: _omit, ...partial } = progress
    expect(
      watchProgressMutationResponseSchema.safeParse(envelope(partial)).success
    ).toBe(false)
    expect(
      watchProgressResponseSchema.safeParse(
        envelope([{ ...progress, episodeId: null }])
      ).success
    ).toBe(false)
  })
})
