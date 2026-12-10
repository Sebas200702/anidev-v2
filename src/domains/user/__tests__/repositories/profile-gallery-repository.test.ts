/**
 * Unit tests for `profileGalleryRepository.hasSafeAnimeBanner`.
 *
 * @module domains/user/__tests__/repositories/profile-gallery-repository
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWhere } from '@shared/__tests__/helpers/drizzle-capture'
import { InfraError } from '@shared/errors/app-error'
import {
  chainRecording,
  throwOnQuery,
} from '@shared/__tests__/helpers/drizzle-mock'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const { select } = vi.hoisted(() => ({ select: vi.fn() }))
vi.mock('@db/client', () => ({ db: { select } }))
vi.mock('drizzle-orm', async (orig) => ({
  ...(await orig<typeof import('drizzle-orm')>()),
  and: (...conditions: unknown[]) => ({ and: conditions }),
  or: (...conditions: unknown[]) => ({ or: conditions }),
  eq: (column: { name: string }, value: unknown) => ({
    eq: [column.name, value],
  }),
  isNull: (column: { name: string }) => ({ isNull: column.name }),
  notInArray: (column: { name: string }, values: unknown[]) => ({
    notInArray: [column.name, values],
  }),
}))

const { profileGalleryRepository } = await import(
  '@user/repositories/profile-gallery'
)
const { PROFILE_BANNER_MEDIA_TYPE } = await import('@user/constants')

beforeEach(() => {
  vi.clearAllMocks()
})

describe('profileGalleryRepository.hasSafeAnimeBanner', () => {
  it('is true when a banner row matches', async () => {
    select.mockReturnValue(chainRecording([{ id: 3 }]).chain)
    expect(await profileGalleryRepository.hasSafeAnimeBanner(1)).toBe(true)
  })

  it('is false when the anime has no safe banner', async () => {
    select.mockReturnValue(chainRecording([]).chain)
    expect(await profileGalleryRepository.hasSafeAnimeBanner(1)).toBe(false)
  })

  it('filters by anime, banner media type and a non-adult rating, one row', async () => {
    const { chain, calls } = chainRecording([])
    select.mockReturnValue(chain)

    await profileGalleryRepository.hasSafeAnimeBanner(5114)

    const { and: conditions } = (calls.where ?? [])[0] as { and: unknown[] }
    expect(conditions.slice(0, 2)).toEqual([
      { eq: ['mal_id', 5114] },
      { eq: ['media_type', PROFILE_BANNER_MEDIA_TYPE] },
    ])
    const { sql, params } = renderWhere(conditions[2] as never)
    expect(sql).toContain('IS NULL')
    expect(params).toContain('Rx - Hentai')
    expect(calls.limit?.[0]).toBe(1)
  })

  it('also excludes adult genres through the shared floor', async () => {
    const { chain, calls } = chainRecording([])
    select.mockReturnValue(chain)

    await profileGalleryRepository.hasSafeAnimeBanner(5114)

    const { and: conditions } = (calls.where ?? [])[0] as { and: unknown[] }
    const { sql, params } = renderWhere(conditions[2] as never)
    expect(sql).toContain('anime_genre')
    expect(params).toEqual(expect.arrayContaining(['Hentai', 'Erotica']))
  })

  it('wraps database failures in an InfraError', async () => {
    select.mockImplementation(throwOnQuery)
    await expect(
      profileGalleryRepository.hasSafeAnimeBanner(1)
    ).rejects.toBeInstanceOf(InfraError)
  })
})
