/**
 * Party member repository: join, role lookup and changes, listing.
 *
 * @module domains/party/__tests__/repositories/member-repository
 */
import { throwOnQuery } from '@shared/__tests__/helpers/drizzle-mock'
import { InfraError } from '@shared/errors/app-error'
import { describe, expect, it, vi } from 'vitest'
import { h } from '@/test-utils/db-queue-env'
import { resetDbQueueEachTest } from '@/test-utils/db-queue-harness'

await vi.hoisted(() => import('@/test-utils/db-queue-env'))
const { results, builders } = h

const { memberRepository: repo } = await import('@party/repositories/member')

resetDbQueueEachTest(h)

describe('join', () => {
  it('creates a listener and reports it as new', async () => {
    results.push([{ role: 'listener' }])
    await expect(repo.join(1, 'u1')).resolves.toEqual({
      role: 'listener',
      isNew: true,
    })
  })

  it('returns the existing role when already a member', async () => {
    results.push([], [{ role: 'host' }])
    await expect(repo.join(1, 'u1')).resolves.toEqual({
      role: 'host',
      isNew: false,
    })
  })

  it('fails when the member vanished mid-join', async () => {
    results.push([], [])
    await expect(repo.join(1, 'u1')).rejects.toBeInstanceOf(InfraError)
  })

  it('tags database failures', async () => {
    builders.insert.mockImplementation(throwOnQuery)
    await expect(repo.join(1, 'u1')).rejects.toThrow('[JOIN_PARTY_ROOM]')
  })
})

describe('findRole', () => {
  it('returns the role, or undefined for a stranger', async () => {
    results.push([{ role: 'dj' }], [])
    await expect(repo.findRole(1, 'u1')).resolves.toBe('dj')
    await expect(repo.findRole(1, 'u2')).resolves.toBeUndefined()
  })

  it('tags failures', async () => {
    builders.select.mockImplementation(throwOnQuery)
    await expect(repo.findRole(1, 'u1')).rejects.toThrow('[FIND_PARTY_ROLE]')
  })
})

describe('list', () => {
  it('returns the members in join order', async () => {
    const rows = [{ userId: 'a' }, { userId: 'b' }]
    results.push(rows)
    await expect(repo.list(1)).resolves.toBe(rows)
  })

  it('tags failures', async () => {
    builders.select.mockImplementation(throwOnQuery)
    await expect(repo.list(1)).rejects.toThrow('[LIST_PARTY_MEMBERS]')
  })
})

describe('setRole', () => {
  it('is true when a non-host row was updated, false otherwise', async () => {
    results.push([{ userId: 'u1' }], [])
    await expect(repo.setRole(1, 'u1', 'dj' as never)).resolves.toBe(true)
    await expect(repo.setRole(1, 'u1', 'dj' as never)).resolves.toBe(false)
  })

  it('tags failures', async () => {
    builders.update.mockImplementation(throwOnQuery)
    await expect(repo.setRole(1, 'u1', 'dj' as never)).rejects.toThrow(
      '[SET_PARTY_ROLE]'
    )
  })
})
