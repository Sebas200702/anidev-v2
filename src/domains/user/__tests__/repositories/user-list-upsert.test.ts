import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env')

const chain = vi.hoisted(() => {
  const onConflictDoUpdate = vi.fn()
  const returning = vi.fn()
  const values = vi.fn()
  return { onConflictDoUpdate, returning, values }
})
vi.mock('@db/client', () => ({
  db: {
    insert: () => ({
      values: (v: unknown) => {
        chain.values(v)
        return {
          onConflictDoUpdate: (c: unknown) => {
            chain.onConflictDoUpdate(c)
            return { returning: chain.returning }
          },
        }
      },
    }),
  },
}))

import { userListRepository } from '@user/repositories/user-list/repository'

beforeEach(() => {
  vi.clearAllMocks()
  chain.returning.mockResolvedValue([{ animeId: 5 }])
})

describe('upsertUserList', () => {
  it('never sends an empty update set for an id-only entry', async () => {
    await userListRepository.upsertUserList('u1', { animeId: 5 })
    const { set } = chain.onConflictDoUpdate.mock.calls[0][0]
    expect(Object.keys(set).length).toBeGreaterThan(0)
  })

  it('updates only the sent fields otherwise', async () => {
    await userListRepository.upsertUserList('u1', { animeId: 5, score: 7 })
    const { set } = chain.onConflictDoUpdate.mock.calls[0][0]
    expect(set).toEqual({ animeId: 5, score: 7 })
  })
})

describe('upsertUserList when a removal is undone', () => {
  it('keeps the dates of the removed entry, new row or not', async () => {
    const addedAt = '2026-01-02T00:00:00.000Z'
    const updatedAt = '2026-02-03T00:00:00.000Z'
    await userListRepository.upsertUserList('u1', {
      animeId: 5,
      addedAt,
      updatedAt,
    })
    const dates = {
      addedAt: new Date(addedAt),
      updatedAt: new Date(updatedAt),
    }
    expect(chain.values.mock.calls[0][0]).toMatchObject(dates)
    expect(chain.onConflictDoUpdate.mock.calls[0][0].set).toMatchObject(dates)
  })
})
