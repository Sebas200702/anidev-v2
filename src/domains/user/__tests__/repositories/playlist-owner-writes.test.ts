/**
 * Playlist owner repository writes: create, cap, update and remove.
 *
 * @module domains/user/__tests__/repositories/playlist-owner-writes
 */
import {
  chainRecording,
  chainResolving,
  throwOnQuery,
} from '@shared/__tests__/helpers/drizzle-mock'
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

describe('create', () => {
  it('returns the inserted row', async () => {
    results.push([{ id: 5, name: 'Mix' }])
    await expect(repo.create('u1', 'Mix')).resolves.toEqual({
      id: 5,
      name: 'Mix',
    })
  })

  it('tags failures', async () => {
    builders.insert.mockImplementation(throwOnQuery)
    await expect(repo.create('u1', 'Mix')).rejects.toThrow('[CREATE_PLAYLIST]')
  })
})

describe('createWithinCap', () => {
  it('creates while under the cap', async () => {
    results.push([{ total: 1 }], [{ id: 6 }])
    await expect(repo.createWithinCap('u1', 'Mix', 2)).resolves.toEqual({
      status: 'created',
      row: { id: 6 },
    })
  })

  it('stamps publishedAt only when created as published', async () => {
    const valuesOf = async (visibility?: 'unlisted' | 'published') => {
      const { chain, calls } = chainRecording([{ id: 6 }])
      results.push([{ total: 0 }])
      builders.insert.mockReturnValueOnce(chain)
      await repo.createWithinCap('u1', 'Mix', 2, visibility)
      return calls.values?.[0] as Record<string, unknown>
    }
    expect(await valuesOf()).toMatchObject({ visibility: 'private' })
    expect(await valuesOf()).not.toHaveProperty('publishedAt')
    expect(await valuesOf('unlisted')).not.toHaveProperty('publishedAt')
    expect(await valuesOf('published')).toMatchObject({
      visibility: 'published',
      publishedAt: expect.any(Date),
    })
  })

  it('refuses at the cap without inserting', async () => {
    results.push([{ total: 2 }])
    await expect(repo.createWithinCap('u1', 'Mix', 2)).resolves.toEqual({
      status: 'limit',
    })
    expect(builders.insert).not.toHaveBeenCalled()
  })

  it('tags failures', async () => {
    db.transaction.mockRejectedValue(new Error('tx'))
    await expect(repo.createWithinCap('u1', 'Mix', 2)).rejects.toThrow(
      '[CREATE_PLAYLIST]'
    )
  })
})

describe('update', () => {
  const run = async (patch: Parameters<typeof repo.update>[1]) => {
    const { chain, calls } = chainRecording(undefined)
    builders.update.mockReturnValue(chain)
    await repo.update(3, patch)
    return calls.set?.[0] as Record<string, unknown>
  }

  it('sets only the provided fields and bumps updatedAt', async () => {
    const set = await run({ name: 'New' })
    expect(set.name).toBe('New')
    expect(set).not.toHaveProperty('description')
    expect(set).not.toHaveProperty('visibility')
    expect(set.updatedAt).toBeInstanceOf(Date)
  })

  it('stores an empty description as null', async () => {
    expect((await run({ description: '' })).description).toBeNull()
  })

  it('stamps publishedAt when publishing', async () => {
    const set = await run({ visibility: 'published' })
    expect(set.visibility).toBe('published')
    expect(set).toHaveProperty('publishedAt')
  })

  it('does not touch publishedAt for other visibilities', async () => {
    expect(await run({ visibility: 'unlisted' })).not.toHaveProperty(
      'publishedAt'
    )
  })

  it('tags failures', async () => {
    builders.update.mockImplementation(throwOnQuery)
    await expect(repo.update(3, {})).rejects.toThrow('[UPDATE_PLAYLIST]')
  })
})

describe('remove', () => {
  it('deletes by id', async () => {
    results.push(undefined)
    await expect(repo.remove(3)).resolves.toBeUndefined()
    expect(builders.delete).toHaveBeenCalledOnce()
  })

  it('tags failures', async () => {
    builders.delete.mockImplementation(throwOnQuery)
    await expect(repo.remove(3)).rejects.toThrow('[DELETE_PLAYLIST]')
  })
})
