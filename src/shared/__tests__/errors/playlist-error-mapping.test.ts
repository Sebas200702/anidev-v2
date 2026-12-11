/**
 * HTTP mapping of the playlist error codes, plus a guard that the neighbouring
 * existing codes keep their status.
 *
 * @module shared/__tests__/errors/playlist-error-mapping
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', async () => ({
  env: (await import('@shared/__tests__/helpers/test-env')).TEST_ENV,
}))

const { mapErrorToHttp } = await import('@shared/errors/map-error-to-http')
const { DomainError } = await import('@shared/errors/app-error')
const { ErrorCodes } = await import('@shared/errors/codes')

const statusOf = (code: keyof typeof ErrorCodes) =>
  mapErrorToHttp(new DomainError(ErrorCodes[code], 'x')).status

describe('domain error → HTTP status', () => {
  it.each([
    ['PLAYLIST_NOT_FOUND', 404],
    ['PLAYLIST_TRACK_NOT_FOUND', 404],
    ['PLAYLIST_LIMIT_EXCEEDED', 409],
    ['PLAYLIST_TRACK_DUPLICATE', 409],
    ['PLAYLIST_REORDER_INVALID', 400],
  ] as const)('%s → %i', (code, status) => {
    expect(statusOf(code)).toBe(status)
  })

  it.each([
    ['USER_PROFILE_CONFLICT', 409],
    ['MUSIC_NOT_FOUND', 404],
    ['ANIME_INVALID_ID', 400],
  ] as const)('existing %s still maps to %i', (code, status) => {
    expect(statusOf(code)).toBe(status)
  })
})
