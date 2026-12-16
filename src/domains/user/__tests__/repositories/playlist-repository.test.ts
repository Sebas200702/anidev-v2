/**
 * Unit tests for the playlist repository's transactional rules (likes,
 * system upsert, duplication) and published search, with a stubbed `db`.
 *
 * @module domains/user/__tests__/repositories/playlist-repository
 */
import { PgDialect } from 'drizzle-orm/pg-core'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { chainRecording } from '@shared/__tests__/helpers/drizzle-mock'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const tx = vi.hoisted(() => ({
  select: vi.fn(),
  insert: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
  execute: vi.fn(),
}))
const dbMock = vi.hoisted(() => ({
  select: vi.fn(),
  transaction: vi.fn(),
}))
vi.mock('@db/client', () => ({ db: dbMock }))

const { playlistRepository } = await import('@user/repositories/playlist')

/** Queues the rows each next call of `method` resolves to. */
const queue = (method: ReturnType<typeof vi.fn>, ...batches: unknown[][]) => {
  const recorded = batches.map((rows) => {
    const { chain, calls } = chainRecording(rows)
    method.mockReturnValueOnce(chain)
    return calls
  })
  return recorded
}

beforeEach(() => {
  vi.resetAllMocks()
  dbMock.transaction.mockImplementation((cb) => cb(tx))
})

describe('like', () => {
  it('records the like and increments the counter once', async () => {
    queue(tx.select, [{ visibility: 'published', likeCount: 4 }])
    queue(tx.insert, [{ userId: 'u1' }])
    const [update] = queue(tx.update, [{ likeCount: 5 }])

    expect(await playlistRepository.like(7, 'u1')).toEqual({
      status: 'changed',
      likeCount: 5,
    })
    expect(update.set).toBeDefined()
    expect(tx.update).toHaveBeenCalledTimes(1)
  })

  it('accepts likes on unlisted playlists', async () => {
    queue(tx.select, [{ visibility: 'unlisted', likeCount: 0 }])
    queue(tx.insert, [{ userId: 'u1' }])
    queue(tx.update, [{ likeCount: 1 }])

    expect(await playlistRepository.like(7, 'u1')).toEqual({
      status: 'changed',
      likeCount: 1,
    })
  })

  it('is idempotent: an existing like leaves the counter alone', async () => {
    queue(tx.select, [{ visibility: 'published', likeCount: 4 }])
    queue(tx.insert, [])

    expect(await playlistRepository.like(7, 'u1')).toEqual({
      status: 'unchanged',
      likeCount: 4,
    })
    expect(tx.update).not.toHaveBeenCalled()
  })

  it.each([[[]], [[{ visibility: 'private', likeCount: 0 }]]])(
    'refuses a missing or private playlist without writing',
    async (rows) => {
      queue(tx.select, rows)

      expect(await playlistRepository.like(7, 'u1')).toEqual({
        status: 'unavailable',
      })
      expect(tx.insert).not.toHaveBeenCalled()
      expect(tx.update).not.toHaveBeenCalled()
    }
  )
})

describe('unlike', () => {
  it('removes the like and decrements in the same transaction', async () => {
    queue(tx.select, [{ visibility: 'published', likeCount: 5 }])
    queue(tx.delete, [{ userId: 'u1' }])
    queue(tx.update, [{ likeCount: 4 }])

    expect(await playlistRepository.unlike(7, 'u1')).toEqual({
      status: 'changed',
      likeCount: 4,
    })
    expect(dbMock.transaction).toHaveBeenCalledTimes(1)
  })

  it('is idempotent when the user had not liked it', async () => {
    queue(tx.select, [{ visibility: 'published', likeCount: 5 }])
    queue(tx.delete, [])

    expect(await playlistRepository.unlike(7, 'u1')).toEqual({
      status: 'unchanged',
      likeCount: 5,
    })
    expect(tx.update).not.toHaveBeenCalled()
  })

  it.each(['private', 'unlisted'])(
    'still removes the like of a %s playlist',
    async (visibility) => {
      queue(tx.select, [{ visibility, likeCount: 2 }])
      queue(tx.delete, [{ userId: 'u1' }])
      queue(tx.update, [{ likeCount: 1 }])

      expect(await playlistRepository.unlike(7, 'u1')).toEqual({
        status: 'changed',
        likeCount: 1,
      })
    }
  )

  it('reports a missing playlist as unavailable without deleting', async () => {
    queue(tx.select, [])

    expect(await playlistRepository.unlike(7, 'u1')).toEqual({
      status: 'unavailable',
    })
    expect(tx.delete).not.toHaveBeenCalled()
  })
})

describe('findPublished', () => {
  const render = (clause: unknown) =>
    new PgDialect().sqlToQuery(clause as never)

  it('filters published rows, folds the name fragment and caps the page', async () => {
    const [calls] = queue(dbMock.select, [{ id: 1 }])

    await playlistRepository.findPublished({
      query: '  100% Óp_s ',
      sort: 'likes',
      limit: 500,
      offset: 10,
    })

    const where = render(calls.where?.[0])
    expect(where.sql).toContain('"visibility" = $1')
    expect(where.params).toContain('published')
    // Folded like `search_fold(name)`: no accents, separators, wildcards.
    expect(where.sql).toContain(
      `replace(search_fold("playlist"."name"), ' ', '') LIKE`
    )
    expect(where.params).toContain('%100ops%')
    expect(calls.limit).toEqual([50])
    expect(calls.offset).toEqual([10])
  })

  it('adds the owner kind filter only when asked', async () => {
    const [withKind, withoutKind] = queue(dbMock.select, [], [])

    await playlistRepository.findPublished({
      ownerKind: 'system',
      sort: 'recent',
      limit: 10,
      offset: 0,
    })
    await playlistRepository.findPublished({
      sort: 'recent',
      limit: 10,
      offset: 0,
    })

    expect(render(withKind.where?.[0]).params).toContain('system')
    expect(render(withoutKind.where?.[0]).params).not.toContain('system')
  })
})

describe('upsertSystemPlaylist', () => {
  const run = (musicIds: number[]) => {
    const [insertPlaylist] = queue(tx.insert, [{ id: 11 }])
    const [deleteTracks] = queue(tx.delete, [])
    const insertTracks = musicIds.length ? queue(tx.insert, [])[0] : undefined
    return playlistRepository
      .upsertSystemPlaylist({
        generatorKey: 'season:2024-fall',
        name: 'Fall 2024',
        musicIds,
      })
      .then((result) => ({
        result,
        insertPlaylist,
        deleteTracks,
        insertTracks,
      }))
  }

  it('replaces tracks with dense positions, dropping duplicates', async () => {
    const { result, insertTracks, insertPlaylist } = await run([5, 9, 5, 2])

    expect(result).toEqual({ id: 11, trackCount: 3 })
    expect(insertTracks?.values?.[0]).toEqual([
      { playlistId: 11, musicId: 5, position: 0 },
      { playlistId: 11, musicId: 9, position: 1 },
      { playlistId: 11, musicId: 2, position: 2 },
    ])
    expect(insertPlaylist.values?.[0]).toMatchObject({
      userId: null,
      ownerKind: 'system',
      visibility: 'published',
      generatorKey: 'season:2024-fall',
    })
    expect(dbMock.transaction).toHaveBeenCalledTimes(1)
  })

  it('is idempotent: the same input twice produces the same writes', async () => {
    const first = await run([1, 2])
    const second = await run([1, 2])

    expect(second.result).toEqual(first.result)
    expect(second.insertTracks?.values).toEqual(first.insertTracks?.values)
  })

  it('stores an empty playlist without inserting tracks', async () => {
    const { result } = await run([])
    expect(result).toEqual({ id: 11, trackCount: 0 })
    expect(tx.insert).toHaveBeenCalledTimes(1)
  })
})

describe('duplicate', () => {
  const params = {
    sourceId: 3,
    userId: 'u1',
    maxPlaylists: 200,
    maxTracks: 1000,
  }

  it('creates a private copy owned by the caller, linked to the source', async () => {
    queue(
      tx.select,
      [{ name: 'x'.repeat(150), description: 'd' }],
      [{ total: 2 }]
    )
    const [insertCalls] = queue(tx.insert, [{ id: 8 }])
    tx.execute.mockResolvedValue(undefined)

    expect(await playlistRepository.duplicate(params)).toEqual({
      status: 'created',
      id: 8,
    })
    expect(insertCalls.values?.[0]).toMatchObject({
      userId: 'u1',
      ownerKind: 'user',
      visibility: 'private',
      sourcePlaylistId: 3,
      name: 'x'.repeat(100),
      description: 'd',
    })
    expect(tx.execute).toHaveBeenCalledTimes(2)
  })

  it('uses the given name and never touches likes', async () => {
    queue(tx.select, [{ name: 'Src', description: null }], [{ total: 0 }])
    const [insertCalls] = queue(tx.insert, [{ id: 9 }])

    await playlistRepository.duplicate({ ...params, name: 'Mine' })

    expect(insertCalls.values?.[0]).toMatchObject({ name: 'Mine' })
    expect(insertCalls.values?.[0]).not.toHaveProperty('likeCount')
  })

  it('reports an unavailable source and the playlist cap without inserting', async () => {
    queue(tx.select, [])
    expect(await playlistRepository.duplicate(params)).toEqual({
      status: 'unavailable',
    })

    queue(tx.select, [{ name: 'Src', description: null }], [{ total: 200 }])
    expect(await playlistRepository.duplicate(params)).toEqual({
      status: 'limit',
    })
    expect(tx.insert).not.toHaveBeenCalled()
  })
})
