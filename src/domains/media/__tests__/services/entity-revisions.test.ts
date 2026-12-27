import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { dropEntityRevisions, getEntityRevision } from '@utils/entity-revision'

const repo = vi.hoisted(() => ({
  readXmin: vi.fn(),
  readSince: vi.fn(),
  readOne: vi.fn(),
}))
vi.mock('@media/repositories/media-revision', () => ({
  mediaRevisionRepository: repo,
}))
vi.mock('@utils/logger-util', () => ({ logger: { warn: vi.fn() } }))

import {
  confirmEntityRevision,
  refreshEntityRevisions,
  resetEntityRevisions,
} from '@media/services/entity-revisions'

const row = { entityType: 'anime', entityId: 1, revision: 100 }

let clock = 0

beforeEach(() => {
  clock += 1_000_000
  vi.useFakeTimers({ now: clock })
  vi.clearAllMocks()
  resetEntityRevisions()
  dropEntityRevisions()
  repo.readXmin.mockResolvedValue('50')
  repo.readSince.mockResolvedValue([
    { entityType: '*', entityId: 0, revision: 10 },
    row,
  ])
})
afterEach(() => vi.useRealTimers())

describe('refreshEntityRevisions', () => {
  it('loads everything once, then what transactions since wrote', async () => {
    await refreshEntityRevisions()
    expect(repo.readSince).toHaveBeenLastCalledWith(undefined)
    repo.readXmin.mockResolvedValue('60')
    await refreshEntityRevisions()
    expect(repo.readSince).toHaveBeenLastCalledWith('50')
    expect(getEntityRevision('anime', 1)).toBe(100)
  })

  it('stays unloaded when the table cannot be read', async () => {
    repo.readSince.mockRejectedValue(new Error('no such table'))
    await refreshEntityRevisions()
    expect(getEntityRevision('anime', 1)).toBeUndefined()
  })

  it('forgets a registry it could not refresh for five minutes', async () => {
    await refreshEntityRevisions()
    repo.readSince.mockRejectedValue(new Error('down'))
    await refreshEntityRevisions()
    expect(getEntityRevision('anime', 1)).toBe(100)
    vi.advanceTimersByTime(301_000)
    await refreshEntityRevisions()
    expect(getEntityRevision('anime', 1)).toBeUndefined()
  })
})

describe('confirmEntityRevision', () => {
  const onRead = vi.fn()

  it('is never true before the registry loads, and reads nothing', async () => {
    expect(await confirmEntityRevision('anime', 1, 100, onRead)).toBe(false)
    expect(repo.readOne).not.toHaveBeenCalled()
  })

  it('answers from memory for the known or an older number', async () => {
    await refreshEntityRevisions()
    expect(await confirmEntityRevision('anime', 1, 100, onRead)).toBe(true)
    expect(await confirmEntityRevision('anime', 2, 10, onRead)).toBe(true)
    expect(await confirmEntityRevision('anime', 1, 99, onRead)).toBe(false)
    expect(await confirmEntityRevision('music', 1, 0, onRead)).toBe(false)
    expect(onRead).not.toHaveBeenCalled()
    expect(repo.readOne).not.toHaveBeenCalled()
  })

  it('asks the database about a newer number, paid and throttled', async () => {
    await refreshEntityRevisions()
    repo.readOne.mockResolvedValue(200)
    expect(await confirmEntityRevision('anime', 1, 200, onRead)).toBe(true)
    expect(onRead).toHaveBeenCalledTimes(1)
    expect(getEntityRevision('anime', 1)).toBe(200)
    expect(await confirmEntityRevision('anime', 1, 300, onRead)).toBe(false)
    expect(repo.readOne).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(6000)
    expect(await confirmEntityRevision('anime', 1, 300, onRead)).toBe(false)
    expect(repo.readOne).toHaveBeenCalledTimes(2)
  })

  it('does not ask about a number from the future', async () => {
    await refreshEntityRevisions()
    expect(
      await confirmEntityRevision(
        'anime',
        1,
        Date.now() + 2 * 86_400_000,
        onRead
      )
    ).toBe(false)
    expect(repo.readOne).not.toHaveBeenCalled()
  })
})
