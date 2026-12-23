/**
 * What the host does to members: permissions, hand-over and removal.
 *
 * @module domains/party/__tests__/repositories/member-admin-repository
 */
import { throwOnQuery } from '@shared/__tests__/helpers/drizzle-mock'
import { describe, expect, it, vi } from 'vitest'
import { h } from '@/test-utils/db-queue-env'
import { resetDbQueueEachTest } from '@/test-utils/db-queue-harness'

await vi.hoisted(() => import('@/test-utils/db-queue-env'))
const { results, builders, db } = h

const { memberAdminRepository: repo } = await import(
  '@party/repositories/member'
)

resetDbQueueEachTest(h)

describe('findAccess', () => {
  it('returns role and changes, or undefined for a stranger', async () => {
    const access = { role: 'dj', overrides: { skip: false } }
    results.push([access], [])
    await expect(repo.findAccess(1, 'u1')).resolves.toEqual(access)
    await expect(repo.findAccess(1, 'ghost')).resolves.toBeUndefined()
  })

  it('tags failures', async () => {
    builders.select.mockImplementation(throwOnQuery)
    await expect(repo.findAccess(1, 'u1')).rejects.toThrow(
      '[FIND_PARTY_ACCESS]'
    )
  })
})

describe('setOverrides', () => {
  it('is true only when a member that is not the host was changed', async () => {
    results.push([{ userId: 'u1' }], [])
    await expect(repo.setOverrides(1, 'u1', {})).resolves.toBe(true)
    await expect(repo.setOverrides(1, 'host', {})).resolves.toBe(false)
  })
})

describe('transferHost', () => {
  // Query order: lock room, read members, step down, step up.
  const members = [
    { userId: 'ari', role: 'host' },
    { userId: 'noa', role: 'listener' },
  ]

  it('moves the role from the host to a member', async () => {
    results.push(undefined, members, undefined, undefined)
    await expect(repo.transferHost(1, 'ari', 'noa')).resolves.toBe(true)
    expect(builders.update).toHaveBeenCalledTimes(2)
  })

  it('changes nothing when the caller lost the role or the target left', async () => {
    results.push(undefined, members, undefined, members)
    await expect(repo.transferHost(1, 'noa', 'ari')).resolves.toBe(false)
    await expect(repo.transferHost(1, 'ari', 'ghost')).resolves.toBe(false)
    expect(builders.update).not.toHaveBeenCalled()
  })

  it('tags failures', async () => {
    db.transaction.mockRejectedValue(new Error('tx'))
    await expect(repo.transferHost(1, 'a', 'b')).rejects.toThrow(
      '[TRANSFER_PARTY_HOST]'
    )
  })
})

describe('remove', () => {
  it('remembers who was taken out', async () => {
    results.push([{ userId: 'noa' }], undefined)
    await expect(repo.remove(1, 'noa')).resolves.toBe(true)
    expect(builders.insert).toHaveBeenCalledTimes(1)
  })

  it('does nothing to the host or a stranger', async () => {
    results.push([])
    await expect(repo.remove(1, 'host')).resolves.toBe(false)
    expect(builders.insert).not.toHaveBeenCalled()
  })
})

describe('wasRemoved', () => {
  it('knows who may not come back', async () => {
    results.push([{ userId: 'noa' }], [])
    await expect(repo.wasRemoved(1, 'noa')).resolves.toBe(true)
    await expect(repo.wasRemoved(1, 'mika')).resolves.toBe(false)
  })
})
