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
  notLike: (column: { name: string }, pattern: unknown) => ({
    notLike: [column.name, pattern],
  }),
}))

const { profileGalleryCastRepository, profileGalleryRepository } = await import(
  '@user/repositories/profile-gallery'
)
const { PROFILE_BANNER_MEDIA_TYPE } = await import('@user/constants')
const { PROVISIONAL_NAME_PATTERN } = await import(
  '@people/repositories/shared/sql'
)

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
    const { sql } = renderWhere(conditions[2] as never)
    expect(sql).toContain('NOT "anime"."is_adult"')
    expect(calls.limit?.[0]).toBe(1)
  })

  it('checks background media when requested for gallery banner variants', async () => {
    const { chain, calls } = chainRecording([{ id: 7 }])
    select.mockReturnValue(chain)

    expect(
      await profileGalleryRepository.hasSafeAnimeBanner(5114, 'background')
    ).toBe(true)

    const { and: conditions } = (calls.where ?? [])[0] as { and: unknown[] }
    expect(conditions.slice(0, 2)).toEqual([
      { eq: ['mal_id', 5114] },
      { eq: ['media_type', 'background'] },
    ])
  })

  it('also excludes adult genres through the shared floor', async () => {
    const { chain, calls } = chainRecording([])
    select.mockReturnValue(chain)

    await profileGalleryRepository.hasSafeAnimeBanner(5114)

    const { and: conditions } = (calls.where ?? [])[0] as { and: unknown[] }
    const { sql } = renderWhere(conditions[2] as never)
    expect(sql).not.toContain('anime_genre')
    expect(sql).toContain('is_adult')
  })

  it('wraps database failures in an InfraError', async () => {
    select.mockImplementation(throwOnQuery)
    await expect(
      profileGalleryRepository.hasSafeAnimeBanner(1)
    ).rejects.toBeInstanceOf(InfraError)
  })
})

describe('profileGalleryCastRepository.getCast', () => {
  it('returns empty immediately when no anime ids are given', async () => {
    expect(await profileGalleryCastRepository.getCast([])).toEqual([])
    expect(select).not.toHaveBeenCalled()
  })

  it('filters out unsafe characters and provisional character names', async () => {
    const { chain, calls } = chainRecording([])
    const inner = chainRecording([]).chain
    select.mockReturnValueOnce(chain).mockReturnValueOnce(inner)

    await profileGalleryCastRepository.getCast([5114])

    const { and: conditions } = (calls.where ?? [])[0] as { and: unknown[] }
    expect(conditions).toContainEqual({ eq: ['is_safe', true] })
    expect(conditions).toContainEqual({
      notLike: ['name', PROVISIONAL_NAME_PATTERN],
    })
  })

  it('wraps database failures in an InfraError', async () => {
    select.mockImplementation(throwOnQuery)
    await expect(
      profileGalleryCastRepository.getCast([1])
    ).rejects.toBeInstanceOf(InfraError)
  })
})
