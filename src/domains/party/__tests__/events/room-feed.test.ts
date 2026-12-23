/**
 * @module domains/party/__tests__/events/room-feed
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const hub = vi.hoisted(() => ({ subscribeToRoom: vi.fn() }))
vi.mock('@party/events/hub', () => hub)

import { createRoomFeed } from '@party/events/room-feed'

const event = (type: string, data: unknown = null) => ({ type, data }) as never

const setup = (options: Partial<Parameters<typeof createRoomFeed>[0]> = {}) => {
  const log: string[] = []
  let push: (e: unknown) => void = () => undefined
  const unsubscribe = vi.fn(async () => {
    log.push('unsubscribe')
  })
  hub.subscribeToRoom.mockImplementation(async (_code, handler) => {
    log.push('subscribe')
    push = handler
    return unsubscribe
  })
  const deliver = vi.fn((e: { type: string }) => log.push(`deliver:${e.type}`))
  const onEnd = vi.fn(() => log.push('end'))
  const feed = createRoomFeed({
    code: 'ROOM',
    deliver,
    onEnd,
    userId: 'me',
    ...options,
  })
  return {
    feed,
    log,
    push: (e: unknown) => push(e),
    unsubscribe,
    deliver,
    onEnd,
  }
}

beforeEach(() => hub.subscribeToRoom.mockReset())

describe('createRoomFeed', () => {
  it('subscribes before it reads the snapshot', async () => {
    const log: string[] = []
    const s = setup({
      getInitialEvents: async () => {
        log.push('snapshot')
        return [event('members')]
      },
    })
    hub.subscribeToRoom.mockImplementationOnce(async () => {
      log.push('subscribe')
      return s.unsubscribe
    })
    await s.feed.start()
    expect(log).toEqual(['subscribe', 'snapshot'])
  })

  it('holds live events that arrive during the snapshot and flushes them after it', async () => {
    let release: () => void = () => undefined
    const s = setup({
      getInitialEvents: () =>
        new Promise((resolve) => {
          release = () => resolve([event('members'), event('playback')])
        }),
    })
    const started = s.feed.start()
    await vi.waitFor(() => expect(hub.subscribeToRoom).toHaveBeenCalled())
    await new Promise((resolve) => setTimeout(resolve, 0))
    s.push(event('command'))
    expect(s.deliver).not.toHaveBeenCalled()
    release()
    await started
    expect(s.log.filter((l) => l.startsWith('deliver'))).toEqual([
      'deliver:members',
      'deliver:playback',
      'deliver:command',
    ])
    s.push(event('chat'))
    expect(s.deliver).toHaveBeenLastCalledWith(event('chat'))
  })

  it('unsubscribes once and ends once on close', async () => {
    const s = setup()
    await s.feed.start()
    await s.feed.close()
    await s.feed.close()
    expect(s.unsubscribe).toHaveBeenCalledTimes(1)
    expect(s.onEnd).toHaveBeenCalledTimes(1)
    expect(s.log.indexOf('unsubscribe')).toBeLessThan(s.log.indexOf('end'))
  })

  it('ends on the closed event, after delivering it', async () => {
    const s = setup()
    await s.feed.start()
    s.push(event('closed'))
    await vi.waitFor(() => expect(s.onEnd).toHaveBeenCalled())
    expect(s.deliver).toHaveBeenCalledWith(event('closed'))
  })

  it('ends without delivering the own left event', async () => {
    const s = setup()
    await s.feed.start()
    s.push(event('members', { action: 'left', userId: 'me' }))
    await vi.waitFor(() => expect(s.onEnd).toHaveBeenCalled())
    expect(s.deliver).not.toHaveBeenCalled()
  })

  it('ends without a snapshot when the user is no longer a member', async () => {
    const getInitialEvents = vi.fn(async () => [event('members')])
    const s = setup({ isMember: async () => false, getInitialEvents })
    await s.feed.start()
    expect(getInitialEvents).not.toHaveBeenCalled()
    expect(s.onEnd).toHaveBeenCalled()
    expect(s.unsubscribe).toHaveBeenCalled()
  })

  it('releases what it set up when it was closed while starting', async () => {
    let finish: (value: never[]) => void = () => undefined
    const unwatch = vi.fn()
    const s = setup({
      getInitialEvents: () => new Promise((resolve) => (finish = resolve)),
      watch: () => unwatch,
    })
    const started = s.feed.start()
    await vi.waitFor(() => expect(hub.subscribeToRoom).toHaveBeenCalled())
    await new Promise((resolve) => setTimeout(resolve, 0))
    await s.feed.close()
    finish([])
    await started
    expect(s.unsubscribe).toHaveBeenCalledTimes(1)
  })
})
