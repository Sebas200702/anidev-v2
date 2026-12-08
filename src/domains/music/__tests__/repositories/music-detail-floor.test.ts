/**
 * Parental `safe` floor of the music detail lookup.
 *
 * @module domains/music/__tests__/repositories/music-detail-floor
 */
import { describe, expect, it, vi } from 'vitest'
import {
  captureWhere,
  containsChunk,
} from '@shared/__tests__/helpers/drizzle-capture'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const { select, floor } = vi.hoisted(() => ({
  select: vi.fn(),
  floor: { sentinel: {} as unknown },
}))
vi.mock('@db/client', () => ({ db: { select } }))
vi.mock('@music/repositories/safe-music', () => ({
  safeMusicFilter: () => floor.sentinel,
}))

const { musicRepository } = await import('@music/repositories/music')

describe('musicRepository.getMusicById', () => {
  it('composes the parental floor into the lookup', async () => {
    const { chain, wheres } = captureWhere([])
    select.mockReturnValue(chain)

    await musicRepository.getMusicById(1)

    expect(containsChunk(wheres[0], floor.sentinel)).toBe(true)
  })
})
