/**
 * Unit tests for `musicStreamRepository.findStreamsByMusicId(s)`.
 *
 * @module domains/music/__tests__/repositories/music-stream-repository
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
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
  eq: (column: { name: string }, value: unknown) => ({
    eq: [column.name, value],
  }),
  inArray: (column: { name: string }, values: unknown[]) => ({
    inArray: [column.name, values],
  }),
}))

const { musicStreamRepository } = await import(
  '@music/repositories/music-stream'
)

const stream = {
  id: 1,
  musicId: 42,
  provider: 'spotify',
  url: 'https://open.spotify.com/track/1',
  externalId: '1',
  country: null,
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('musicStreamRepository.findStreamsByMusicId', () => {
  it('returns the store links of the music record', async () => {
    const { chain, calls } = chainRecording([stream])
    select.mockReturnValue(chain)

    const rows = await musicStreamRepository.findStreamsByMusicId(42)

    expect(rows).toEqual([stream])
    expect(calls.where?.[0]).toEqual({ eq: ['music_id', 42] })
  })

  it('selects only the stream columns', async () => {
    const { chain } = chainRecording([])
    select.mockReturnValue(chain)

    await musicStreamRepository.findStreamsByMusicId(42)

    expect(Object.keys(select.mock.calls[0][0])).toEqual([
      'id',
      'musicId',
      'provider',
      'url',
      'externalId',
      'country',
    ])
  })

  it('returns an empty list when the music has no streams', async () => {
    select.mockReturnValue(chainRecording([]).chain)
    expect(await musicStreamRepository.findStreamsByMusicId(7)).toEqual([])
  })

  it('wraps database failures in an InfraError', async () => {
    select.mockImplementation(throwOnQuery)
    await expect(
      musicStreamRepository.findStreamsByMusicId(42)
    ).rejects.toBeInstanceOf(InfraError)
  })
})

describe('musicStreamRepository.findStreamsByMusicIds', () => {
  it('loads the store links of every music id in one query', async () => {
    const { chain, calls } = chainRecording([stream])
    select.mockReturnValue(chain)

    const rows = await musicStreamRepository.findStreamsByMusicIds([42, 7])

    expect(rows).toEqual([stream])
    expect(calls.where?.[0]).toEqual({ inArray: ['music_id', [42, 7]] })
  })

  it('skips the query for an empty id list', async () => {
    expect(await musicStreamRepository.findStreamsByMusicIds([])).toEqual([])
    expect(select).not.toHaveBeenCalled()
  })

  it('wraps database failures in an InfraError', async () => {
    select.mockImplementation(throwOnQuery)
    await expect(
      musicStreamRepository.findStreamsByMusicIds([42])
    ).rejects.toBeInstanceOf(InfraError)
  })
})
