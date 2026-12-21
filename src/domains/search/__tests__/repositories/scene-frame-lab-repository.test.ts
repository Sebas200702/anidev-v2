/**
 * Unit tests for {@link sceneFrameLabRepository}.
 *
 * @module domains/search/__tests__/repositories/scene-frame-lab-repository
 * @remarks
 * Regression: `GET /lab/scene-hash` without `?pick=` parsed the pick to NaN
 * and sent it to Postgres, which failed with an InfraError (HTTP 500).
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const { execute } = vi.hoisted(() => ({ execute: vi.fn() }))
vi.mock('@db/client', () => ({ db: { execute } }))

import { sceneFrameLabRepository } from '@search/repositories/scene-frame/lab'

describe('sceneFrameLabRepository.findIndexedEpisode', () => {
  beforeEach(() => execute.mockReset())

  it('returns null without querying when the pick is NaN', async () => {
    const found = await sceneFrameLabRepository.findIndexedEpisode(
      Number.NaN,
      Number.NaN
    )
    expect(found).toBeNull()
    expect(execute).not.toHaveBeenCalled()
  })

  it('still resolves a valid pick', async () => {
    execute.mockResolvedValue({ rows: [{ title: 'Cowboy Bebop' }] })
    expect(await sceneFrameLabRepository.findIndexedEpisode(1, 1)).toEqual({
      animeId: 1,
      title: 'Cowboy Bebop',
      episodes: [1],
    })
  })
})
