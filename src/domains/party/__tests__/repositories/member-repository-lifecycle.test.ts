/**
 * Party member repository: touch, leave with host handover and closing a room.
 *
 * @module domains/party/__tests__/repositories/member-repository-lifecycle
 */
import {
  chainResolving,
  throwOnQuery,
} from '@shared/__tests__/helpers/drizzle-mock'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

/** Results consumed, in order, by every query the repository starts. */
const results: unknown[] = []
const next = () => chainResolving(results.shift())
const builders = vi.hoisted(() => ({
  select: vi.fn(),
  insert: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
}))
const db = vi.hoisted(() => ({
  ...builders,
  transaction: vi.fn(),
}))
vi.mock('@db/client', () => ({ db }))

const { memberRepository: repo } = await import('@party/repositories/member')

beforeEach(() => {
  results.length = 0
  for (const fn of Object.values(builders))
    fn.mockReset().mockImplementation(next)
  db.transaction.mockReset().mockImplementation((cb) => cb(builders))
})

describe('touch', () => {
  it('bumps the member and the room activity', async () => {
    results.push([{ userId: 'u1' }], undefined)
    await expect(repo.touch(1, 'u1')).resolves.toBe(true)
    expect(builders.update).toHaveBeenCalledTimes(2)
  })

  it('leaves the room alone when the member is unknown', async () => {
    results.push([])
    await expect(repo.touch(1, 'ghost')).resolves.toBe(false)
    expect(builders.update).toHaveBeenCalledTimes(1)
  })

  it('tags failures', async () => {
    db.transaction.mockRejectedValue(new Error('tx'))
    await expect(repo.touch(1, 'u1')).rejects.toThrow('[TOUCH_PARTY_MEMBER]')
  })
})

describe('leave', () => {
  // Query order: lock room, delete member, pick successor, then updates.
  it('reports a stranger leaving without side effects', async () => {
    results.push(undefined, [])
    await expect(repo.leave(1, 'ghost')).resolves.toEqual({
      wasMember: false,
      newHostId: undefined,
      isClosed: false,
    })
    expect(builders.update).not.toHaveBeenCalled()
  })

  it('closes the room when the last member leaves', async () => {
    results.push(undefined, [{ role: 'host' }], [], undefined)
    await expect(repo.leave(1, 'u1')).resolves.toEqual({
      wasMember: true,
      newHostId: undefined,
      isClosed: true,
    })
    expect(builders.update).toHaveBeenCalledTimes(1)
  })

  it('hands the host role to the longest-standing member', async () => {
    results.push(undefined, [{ role: 'host' }], [{ userId: 'u2' }], undefined)
    await expect(repo.leave(1, 'u1')).resolves.toEqual({
      wasMember: true,
      newHostId: 'u2',
      isClosed: false,
    })
  })

  it('keeps the host when a listener leaves', async () => {
    results.push(undefined, [{ role: 'listener' }], [{ userId: 'u2' }])
    await expect(repo.leave(1, 'u3')).resolves.toEqual({
      wasMember: true,
      newHostId: undefined,
      isClosed: false,
    })
    expect(builders.update).not.toHaveBeenCalled()
  })

  it('tags failures', async () => {
    db.transaction.mockRejectedValue(new Error('tx'))
    await expect(repo.leave(1, 'u1')).rejects.toThrow('[LEAVE_PARTY_ROOM]')
  })
})

describe('closeRoom', () => {
  it('is true only when an active room was closed', async () => {
    results.push([{ id: 1 }], [])
    await expect(repo.closeRoom(1)).resolves.toBe(true)
    await expect(repo.closeRoom(1)).resolves.toBe(false)
  })

  it('tags failures', async () => {
    builders.update.mockImplementation(throwOnQuery)
    await expect(repo.closeRoom(1)).rejects.toThrow('[CLOSE_PARTY_ROOM]')
  })
})
