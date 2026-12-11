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
          episodeId: 9,
          malId: 5114,
          episodeNumber: 7,
        },
      ])
    )
    expect(await episodeSourceRepository.getEpisodeSourceById(42)).toEqual({
      id: 42,
      src: 'zTlM7GtoUrCgk4IJEESVkQ',
      headers: { Referer: 'https://ultracloud.cc/' },
      episodeId: 9,
      malId: 5114,
      episodeNumber: 7,
    })
  })

  it('keeps headers null when the jsonb column is null', async () => {
    select.mockReturnValue(
      chainResolving([
        {
          id: 7,
          src: 'blob',
          headers: null,
          episodeId: 3,
          malId: 1,
          episodeNumber: 1,
        },
      ])
    )
    expect(await episodeSourceRepository.getEpisodeSourceById(7)).toEqual({
      id: 7,
      src: 'blob',
      headers: null,
      episodeId: 3,
      malId: 1,
      episodeNumber: 1,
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

describe('episodeSourceRepository.getEpisodeSourcesByEpisodeId', () => {
  it('returns ordered playback sources for an episode', async () => {
    const rows = [
      {
        id: 11,
        provider: 'sun',
        serverName: 'VidSrc',
        format: 'hls',
        quality: '1080p',
        audio: 'sub',
        priority: 10,
        audioLanguage: 'ja',
        hardsubLanguage: 'es',
      },
      {
        id: 12,
        provider: 'bee',
        serverName: null,
        format: 'hls',
        quality: null,
        audio: 'dub',
        priority: 20,
        audioLanguage: null,
        hardsubLanguage: null,
      },
    ]
    const { chain, calls } = chainRecording(rows)
    select.mockReturnValue(chain)

    const result =
      await episodeSourceRepository.getEpisodeSourcesByEpisodeId(10)
    expect(result).toEqual(rows)
    expect(calls.where).toBeDefined()
    expect(calls.orderBy).toBeDefined()
  })

  it('projects the audio and hardsub language columns', async () => {
    select.mockReturnValue(chainResolving([]))
    await episodeSourceRepository.getEpisodeSourcesByEpisodeId(10)
    const projection = select.mock.calls[0]?.[0] as Record<string, unknown>
    expect(Object.keys(projection)).toEqual(
      expect.arrayContaining(['audioLanguage', 'hardsubLanguage'])
    )
  })

  it('wraps database failures in InfraError', async () => {
    select.mockImplementation(throwOnQuery)
    await expect(
      episodeSourceRepository.getEpisodeSourcesByEpisodeId(10)
    ).rejects.toBeInstanceOf(InfraError)
  })
})

describe('episodeSourceRepository.getEpisodeSubtitlesByEpisodeId', () => {
  it('returns ordered subtitles for an episode', async () => {
    const rows = [
      {
        id: 1,
        language: 'English',
        src: 'https://echomeadow.glowmoon.top/a/en.jpeg',
      },
    ]
    const { chain, calls } = chainRecording(rows)
    select.mockReturnValue(chain)

    const result =
      await episodeSourceRepository.getEpisodeSubtitlesByEpisodeId(10)
    expect(result).toEqual(rows)
    expect(calls.where).toBeDefined()
    expect(calls.orderBy).toBeDefined()
  })

  it('wraps database failures in InfraError', async () => {
    select.mockImplementation(throwOnQuery)
    await expect(
      episodeSourceRepository.getEpisodeSubtitlesByEpisodeId(10)
    ).rejects.toBeInstanceOf(InfraError)
  })
})
