/** Stories nothing can be written from leave the queue until their facts change. */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { composePending } from '@news/services/composer'

const repo = vi.hoisted(() => ({
  pendingStoryIds: vi.fn(),
  unwrittenMarks: vi.fn(),
}))
const compose = vi.hoisted(() => vi.fn())
const recheck = vi.hoisted(() => vi.fn())
const memory = vi.hoisted(() => ({
  members: new Map<string, number>(),
  isDown: false,
}))

vi.mock('@config/env', () => ({ env: {} }))
vi.mock('@news/services/composer/material', () => ({ loadMaterial: vi.fn() }))
vi.mock('@news/repositories/news-draft/repository', () => ({
  newsDraftRepository: repo,
}))
vi.mock('@news/services/composer/service', () => ({ composeStory: compose }))
vi.mock('@news/services/composer/recheck-due', () => ({ recheckDue: recheck }))
vi.mock('@lib/cache/client', () => {
  const up = () => {
    if (memory.isDown) throw new Error('down')
  }
  return {
    redis: {
      zadd: async (_: string, score: number, member: string) => {
        up()
        memory.members.set(member, score)
      },
      expire: async () => up(),
      zremrangebyscore: async (_: string, __: string, max: number) => {
        up()
        for (const [member, score] of memory.members) {
          if (score <= max) memory.members.delete(member)
        }
      },
      zrange: async () => {
        up()
        return [...memory.members.keys()]
      },
    },
  }
})

const skipped = (storyId: number, reason: string) => ({
  status: 'skipped',
  storyId,
  reason,
  quotaExhausted: false,
})

beforeEach(() => {
  vi.resetAllMocks()
  vi.useRealTimers()
  memory.members.clear()
  memory.isDown = false
  recheck.mockResolvedValue({ checked: 2, published: 1 })
  repo.pendingStoryIds.mockResolvedValue([9, 8])
  repo.unwrittenMarks.mockResolvedValue(
    new Map([
      [9, 'w4:a'],
      [8, 'w4:b'],
    ])
  )
  compose.mockImplementation(async (id) =>
    skipped(id, id === 9 ? 'too-few-facts' : 'waiting')
  )
})

const askedToSkip = () => repo.pendingStoryIds.mock.lastCall?.[2]

describe('composePending', () => {
  it('judges the held drafts before new stories', async () => {
    const order: string[] = []
    recheck.mockImplementation(async () => {
      order.push('recheck')
      return { checked: 2, published: 1 }
    })
    compose.mockImplementation(async (id) => {
      order.push('compose')
      return skipped(id, 'busy')
    })

    const run = await composePending({ limit: 3 })

    expect(recheck).toHaveBeenCalledWith(3)
    expect(order[0]).toBe('recheck')
    expect(run.rechecks).toEqual({ checked: 2, published: 1 })
  })

  it('leaves out a thin story with this mark, not a waiting one', async () => {
    await composePending()
    await composePending()

    expect(askedToSkip()).toEqual([{ id: 9, mark: 'w4:a' }])
  })

  it('forgets after 30 days', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    await composePending()
    vi.setSystemTime(Date.now() + 31 * 86_400_000)
    compose.mockImplementation(async (id) => skipped(id, 'busy'))

    await composePending()

    expect(askedToSkip()).toBeUndefined()
  })

  it('remembers no story that has an article', async () => {
    repo.unwrittenMarks.mockResolvedValue(new Map())
    await composePending()
    await composePending()

    expect(askedToSkip()).toBeUndefined()
  })

  it('works as before without Dragonfly', async () => {
    memory.isDown = true

    const run = await composePending()

    expect(run.results).toHaveLength(2)
    expect(askedToSkip()).toBeUndefined()
  })
})
