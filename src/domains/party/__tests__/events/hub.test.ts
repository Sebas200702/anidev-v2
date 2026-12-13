import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const fake = vi.hoisted(() => {
  const listeners: Record<string, (...args: string[]) => void> = {}
  const subscriber = {
    subscribe: vi.fn(),
    unsubscribe: vi.fn(),
    on: vi.fn((event: string, handler: (...args: string[]) => void) => {
      listeners[event] = handler
    }),
  }
  return { listeners, subscriber, duplicate: vi.fn(() => subscriber) }
})

vi.mock('@lib/cache', () => ({ redis: { duplicate: fake.duplicate } }))

import { subscribeToRoom } from '@party/events/hub'

const channel = (code: string) => `party:room:${code}:events`
const emit = (code: string, payload: unknown) =>
  fake.listeners.message?.(channel(code), JSON.stringify(payload))

const event = { type: 'playback', revision: 4, data: { position: 1 } }

beforeEach(() => {
  fake.subscriber.subscribe.mockReset().mockResolvedValue(1)
  fake.subscriber.unsubscribe.mockReset().mockResolvedValue(0)
})

describe('subscribeToRoom', () => {
  it('subscribes the channel on the first handler only', async () => {
    const stopA = await subscribeToRoom('HUB00001', vi.fn())
    const stopB = await subscribeToRoom('HUB00001', vi.fn())

    expect(fake.subscriber.subscribe).toHaveBeenCalledTimes(1)
    expect(fake.subscriber.subscribe).toHaveBeenCalledWith(channel('HUB00001'))
    await stopA()
    await stopB()
  })

  it('shares one subscriber connection across rooms', async () => {
    const stopA = await subscribeToRoom('HUB00002', vi.fn())
    const stopB = await subscribeToRoom('HUB00003', vi.fn())

    expect(fake.duplicate).toHaveBeenCalledTimes(1)
    await stopA()
    await stopB()
  })

  it('delivers a valid event to every handler of that room only', async () => {
    const mine = vi.fn()
    const alsoMine = vi.fn()
    const other = vi.fn()
    const stops = [
      await subscribeToRoom('HUB00004', mine),
      await subscribeToRoom('HUB00004', alsoMine),
      await subscribeToRoom('HUB00005', other),
    ]

    emit('HUB00004', event)

    expect(mine).toHaveBeenCalledWith(event)
    expect(alsoMine).toHaveBeenCalledWith(event)
    expect(other).not.toHaveBeenCalled()
    await Promise.all(stops.map((stop) => stop()))
  })

  it('ignores malformed or foreign payloads', async () => {
    const handler = vi.fn()
    const stop = await subscribeToRoom('HUB00006', handler)

    fake.listeners.message?.(channel('HUB00006'), 'not json')
    emit('HUB00006', { type: 'unknown-type', data: 1 })
    emit('HUB00006', { type: 'playback', data: 1, extra: true })

    expect(handler).not.toHaveBeenCalled()
    await stop()
  })

  it('unsubscribes the channel when the last handler leaves', async () => {
    const stopA = await subscribeToRoom('HUB00007', vi.fn())
    const stopB = await subscribeToRoom('HUB00007', vi.fn())

    await stopA()
    expect(fake.subscriber.unsubscribe).not.toHaveBeenCalled()
    await stopB()
    expect(fake.subscriber.unsubscribe).toHaveBeenCalledWith(
      channel('HUB00007')
    )
  })

  it('makes unsubscribing idempotent', async () => {
    const stop = await subscribeToRoom('HUB00008', vi.fn())

    await stop()
    await stop()

    expect(fake.subscriber.unsubscribe).toHaveBeenCalledTimes(1)
  })

  it('stops delivering after a handler leaves', async () => {
    const handler = vi.fn()
    const stay = await subscribeToRoom('HUB00009', vi.fn())
    const stop = await subscribeToRoom('HUB00009', handler)

    await stop()
    emit('HUB00009', event)

    expect(handler).not.toHaveBeenCalled()
    await stay()
  })

  it('raises a 503 and forgets the handler when subscribing fails', async () => {
    fake.subscriber.subscribe.mockRejectedValueOnce(new Error('down'))
    const handler = vi.fn()

    await expect(subscribeToRoom('HUB00010', handler)).rejects.toMatchObject({
      code: 'CACHE_ERROR',
    })

    emit('HUB00010', event)
    expect(handler).not.toHaveBeenCalled()
  })
})
