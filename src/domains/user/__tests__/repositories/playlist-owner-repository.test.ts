/**
 * Playlist owner repository reads.
 *
 * @module domains/user/__tests__/repositories/playlist-owner-repository
 */
import { h } from '@/test-utils/db-queue-env'
import { resetDbQueueEachTest } from '@/test-utils/db-queue-harness'
import { describe, expect, it, vi } from 'vitest'
import { InfraError } from '@shared/errors/app-error'
import { throwOnQuery } from '@shared/__tests__/helpers/drizzle-mock'

await vi.hoisted(() => import('@user/__tests__/helpers/playlist-owner-env'))
const { results, builders } = h

const { playlistOwnerRepository: repo } = await import(
  '@user/repositories/playlist/owner'
)

resetDbQueueEachTest(h)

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
