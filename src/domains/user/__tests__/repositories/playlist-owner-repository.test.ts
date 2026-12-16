/**
 * Playlist owner repository reads.
 *
 * @module domains/user/__tests__/repositories/playlist-owner-repository
 */
import {
  chainResolving,
  throwOnQuery,
} from '@shared/__tests__/helpers/drizzle-mock'
import { InfraError } from '@shared/errors/app-error'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const results: unknown[] = []
const next = () => chainResolving(results.shift())
const builders = vi.hoisted(() => ({
  select: vi.fn(),
  insert: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
}))
const db = vi.hoisted(() => ({ ...builders, transaction: vi.fn() }))
vi.mock('@db/client', () => ({ db }))
vi.mock('@user/repositories/playlist/helpers', async (original) => ({
  ...(await original<object>()),
  lockUserPlaylists: vi.fn(),
}))

const { playlistOwnerRepository: repo } = await import(
  '@user/repositories/playlist/owner'
)

beforeEach(() => {
  results.length = 0
  for (const fn of Object.values(builders))
    fn.mockReset().mockImplementation(next)
  db.transaction.mockReset().mockImplementation((cb) => cb(builders))
})

describe('reads', () => {
  it('lists the playlists of a user', async () => {
    const rows = [{ id: 2 }, { id: 1 }]
    results.push(rows)
    await expect(repo.listByUser('u1')).resolves.toBe(rows)
  })

  it('counts, defaulting to zero', async () => {
    results.push([{ total: 4 }], [])
    await expect(repo.countByUser('u1')).resolves.toBe(4)
    await expect(repo.countByUser('u1')).resolves.toBe(0)
  })

  it('finds an owned playlist or undefined', async () => {
    results.push([{ id: 9 }], [])
    await expect(repo.findOwned('u1', 9)).resolves.toEqual({ id: 9 })
    await expect(repo.findOwned('u1', 10)).resolves.toBeUndefined()
  })

  it.each([
    ['listByUser', '[LIST_PLAYLISTS]'],
    ['countByUser', '[COUNT_PLAYLISTS]'],
    ['findOwned', '[FIND_PLAYLIST]'],
  ] as const)('%s tags failures', async (method, tag) => {
    builders.select.mockImplementation(throwOnQuery)
    const error = await (repo[method] as (...a: unknown[]) => Promise<unknown>)(
      'u1',
      1
    ).catch((caught: unknown) => caught)
    expect(error).toBeInstanceOf(InfraError)
    expect((error as Error).message).toContain(tag)
  })
})
