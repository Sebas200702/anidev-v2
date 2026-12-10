/**
 * Unit tests for {@link producerMediaRepository}: logo rows mapped to
 * {@link MediaAsset}, empty result and tagged failures.
 *
 * @module domains/media/__tests__/repositories/producer-media-repository
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { InfraError } from '@shared/errors/app-error'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    DATABASE_URL: 'postgres://test:test@localhost:5432/test',
  },
}))

const { where, orderBy } = vi.hoisted(() => {
  const where = vi.fn()
  return { where, orderBy: vi.fn(() => ({ where })) }
})
vi.mock('@db/client', () => ({
  db: { select: () => ({ from: () => ({ orderBy }) }) },
}))

const { producerMediaRepository: repo } = await import(
  '@media/repositories/producer-media'
)

const params = { mediaType: 'logo', producerId: 11 }

describe('producerMediaRepository.getMediaByEntityAndType', () => {
  beforeEach(() => {
    where.mockReset()
    orderBy.mockClear()
  })

  it('maps rows to media assets, preferred variant first', async () => {
    where.mockResolvedValueOnce([
      {
        id: 1,
        producerId: 11,
        mediaType: 'logo',
        src: 'a.png',
        size: 'large',
        priority: 0,
      },
    ])

    await expect(repo.getMediaByEntityAndType(params)).resolves.toEqual([
      { id: 1, mediaType: 'logo', src: 'a.png', size: 'large' },
    ])
    expect(orderBy).toHaveBeenCalledTimes(1)
    expect(where).toHaveBeenCalledTimes(1)
  })

  it('returns [] when the producer has no media', async () => {
    where.mockResolvedValueOnce([])

    await expect(repo.getMediaByEntityAndType(params)).resolves.toEqual([])
  })

  it('wraps failures in a tagged InfraError', async () => {
    where.mockRejectedValueOnce(new Error('boom'))

    const error = await repo
      .getMediaByEntityAndType(params)
      .catch((caught: unknown) => caught)
    expect(error).toBeInstanceOf(InfraError)
    expect((error as Error).message).toContain(
      '[GET_MEDIA_BY_PRODUCER_ID_AND_TYPE]'
    )
  })
})
