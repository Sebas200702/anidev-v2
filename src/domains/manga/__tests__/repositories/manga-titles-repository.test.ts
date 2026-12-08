/**
 * Unit tests for `mangaTitlesRepository.getSynonyms`.
 *
 * @module domains/manga/__tests__/repositories/manga-titles-repository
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
  asc: (column: { name: string }) => ({ asc: column.name }),
}))

const { mangaTitlesRepository } = await import(
  '@manga/repositories/manga-titles'
)

beforeEach(() => {
  vi.clearAllMocks()
})

describe('mangaTitlesRepository.getSynonyms', () => {
  it('returns the titles scoped to the manga, alphabetically', async () => {
    const { chain, calls } = chainRecording([
      { title: 'Monsuta' },
      { title: 'Monster' },
    ])
    select.mockReturnValue(chain)

    const synonyms = await mangaTitlesRepository.getSynonyms(1)

    expect(synonyms).toEqual(['Monsuta', 'Monster'])
    expect(calls.where?.[0]).toEqual({ eq: ['manga_id', 1] })
    expect(calls.orderBy?.[0]).toEqual({ asc: 'title' })
  })

  it('returns an empty list when the work has no synonyms', async () => {
    select.mockReturnValue(chainRecording([]).chain)
    expect(await mangaTitlesRepository.getSynonyms(2)).toEqual([])
  })

  it('wraps database failures in an InfraError', async () => {
    select.mockImplementation(throwOnQuery)
    await expect(mangaTitlesRepository.getSynonyms(1)).rejects.toBeInstanceOf(
      InfraError
    )
  })
})
