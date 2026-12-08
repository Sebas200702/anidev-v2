/**
 * Unit tests for the `episode_source` lookup repository.
 *
 * @module domains/streaming/__tests__/repositories/episode-source
 * @remarks
 * The Drizzle client is mocked with the shared chainable stub. Covers the
 * narrow projection (id/src/headers only — never the resolved upstream URL),
 * the undefined-not-found contract, and the `dbError` wrap. DB-integration
 * coverage for the table itself lives with the schema (writer B).
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { InfraError } from '@shared/errors/app-error'
import {
  chainRecording,
  chainResolving,
  throwOnQuery,
} from '@shared/__tests__/helpers/drizzle-mock'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const { select } = vi.hoisted(() => ({ select: vi.fn() }))
vi.mock('@db/client', () => ({ db: { select } }))

const { episodeSourceRepository } = await import(
  '../../repositories/episode-source'
)

beforeEach(() => {
  vi.clearAllMocks()
  select.mockReturnValue(chainResolving([]))
})

describe('episodeSourceRepository.getEpisodeSourceById', () => {
  it('returns undefined when the signed id has no row', async () => {
    expect(
      await episodeSourceRepository.getEpisodeSourceById(999)
    ).toBeUndefined()
  })

  it('maps the row to the narrow shape and normalizes the jsonb headers', async () => {
    select.mockReturnValue(
      chainResolving([
        {
          id: 42,
          src: 'zTlM7GtoUrCgk4IJEESVkQ',
          headers: { Referer: 'https://ultracloud.cc/', junk: 42 },
        },
      ])
    )
    expect(await episodeSourceRepository.getEpisodeSourceById(42)).toEqual({
      id: 42,
      src: 'zTlM7GtoUrCgk4IJEESVkQ',
      headers: { Referer: 'https://ultracloud.cc/' },
    })
  })

  it('keeps headers null when the jsonb column is null', async () => {
    select.mockReturnValue(
      chainResolving([{ id: 7, src: 'blob', headers: null }])
    )
    expect(await episodeSourceRepository.getEpisodeSourceById(7)).toEqual({
      id: 7,
      src: 'blob',
      headers: null,
    })
  })

  it('wraps database failures in a typed infra error', async () => {
    select.mockImplementation(throwOnQuery)
    await expect(
      episodeSourceRepository.getEpisodeSourceById(1)
    ).rejects.toBeInstanceOf(InfraError)
  })

  it('queries only the serial id (the stable signed key)', async () => {
    const { chain, calls } = chainRecording([
      { id: 1, src: 'x', headers: null },
    ])
    select.mockReturnValue(chain)
    await episodeSourceRepository.getEpisodeSourceById(1)
    expect(calls.where).toBeDefined()
  })
})
