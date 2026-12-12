/**
 * Integration tests for room events over a real Dragonfly Pub/Sub.
 *
 * @module domains/party/__tests__/events/events.integration
 * @remarks
 * Opt-in: only runs when `RUN_DB_TESTS` is set and `REDIS_URL` points at a
 * reachable Redis-compatible server. Uses reserved room codes (`PARTYIT*`);
 * Pub/Sub keeps no data, so nothing needs cleaning up.
 */
import { afterAll, describe, expect, it } from 'vitest'

const enabled = !!process.env.RUN_DB_TESTS

describe.skipIf(!enabled)('party events (integration)', () => {
  const load = async () => {
    await import('dotenv/config')
    const events = await import('@party/events')
    const { redis } = await import('@lib/cache')
    return { ...events, redis }
  }

  afterAll(async () => {
    const { redis } = await load()
    redis.disconnect()
  })

  it('delivers a published event to a subscribed handler', async () => {
    const { subscribeToRoom, publishPartyEvent } = await load()
    const received: unknown[] = []
    const stop = await subscribeToRoom('PARTYIT10', (event) =>
      received.push(event)
    )

    await publishPartyEvent('PARTYIT10', {
      type: 'playback',
      revision: 3,
      data: { position: 12 },
    })

    await expect
      .poll(() => received, { timeout: 2000 })
      .toEqual([{ type: 'playback', revision: 3, data: { position: 12 } }])
    await stop()
  })

  it('keeps rooms isolated from each other', async () => {
    const { subscribeToRoom, publishPartyEvent } = await load()
    const mine: unknown[] = []
    const theirs: unknown[] = []
    const stopMine = await subscribeToRoom('PARTYIT11', (e) => mine.push(e))
    const stopTheirs = await subscribeToRoom('PARTYIT12', (e) => theirs.push(e))

    await publishPartyEvent('PARTYIT11', { type: 'members', data: 'joined' })

    await expect.poll(() => mine.length, { timeout: 2000 }).toBe(1)
    expect(theirs).toEqual([])
    await stopMine()
    await stopTheirs()
  })

  it('streams the initial state first, then live events, over SSE', async () => {
    const { createPartyEventStream, publishPartyEvent } = await load()
    const controller = new AbortController()
    const response = await createPartyEventStream({
      code: 'PARTYIT13',
      signal: controller.signal,
      getInitialEvents: async () => [
        { type: 'playback', revision: 1, data: 'snapshot' },
      ],
    })
    const reader =
      response.body?.getReader() as ReadableStreamDefaultReader<Uint8Array>
    const decoder = new TextDecoder()
    const next = async () => decoder.decode((await reader.read()).value)

    expect(await next()).toBe('retry: 3000\n\n')
    expect(await next()).toContain('"data":"snapshot"')

    await publishPartyEvent('PARTYIT13', {
      type: 'command',
      revision: 2,
      data: 'live',
    })

    expect(await next()).toContain('"data":"live"')
    controller.abort()
    expect((await reader.read()).done).toBe(true)
  })
})
