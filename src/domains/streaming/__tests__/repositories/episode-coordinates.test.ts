/**
 * Unit tests for the episode coordinates lookup.
 *
 * @module domains/streaming/__tests__/repositories/episode-coordinates
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { InfraError } from '@shared/errors/app-error'
import {
  chainResolving,
  throwOnQuery,
} from '@shared/__tests__/helpers/drizzle-mock'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const { select } = vi.hoisted(() => ({ select: vi.fn() }))
vi.mock('@db/client', () => ({ db: { select } }))

const { episodeCoordinatesRepository } = await import(
  '../../repositories/episode-coordinates'
)

beforeEach(() => {
  vi.clearAllMocks()
  select.mockReturnValue(chainResolving([]))
})

describe('episodeCoordinatesRepository.getByEpisodeId', () => {
  it('returns undefined for an unknown episode', async () => {
    expect(
      await episodeCoordinatesRepository.getByEpisodeId(999)
    ).toBeUndefined()
  })

  it('maps the row to the refresh coordinates', async () => {
    select.mockReturnValue(
      chainResolving([{ episodeId: 9, malId: 5114, episodeNumber: 7 }])
    )
    expect(await episodeCoordinatesRepository.getByEpisodeId(9)).toEqual({
      episodeId: 9,
      malId: 5114,
      episodeNumber: 7,
    })
  })

  it('wraps database failures in a typed infra error', async () => {
    select.mockImplementation(throwOnQuery)
    await expect(
      episodeCoordinatesRepository.getByEpisodeId(9)
    ).rejects.toBeInstanceOf(InfraError)
  })
})
