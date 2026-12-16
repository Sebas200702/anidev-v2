import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const hub = vi.hoisted(() => ({ subscribeToRoom: vi.fn() }))
vi.mock('@party/events/hub', () => hub)

import { formatSseEvent } from '@party/events/sse-format'
import { createPartyEventStream } from '@party/events/stream'

const playback = { type: 'playback', revision: 5, data: { position: 9 } }

const setup = () => {
  let push: (event: unknown) => void = () => undefined
  const stop = vi.fn().mockResolvedValue(undefined)
  hub.subscribeToRoom.mockImplementation(
    async (_code: string, handler: (event: unknown) => void) => {
      push = handler
      return stop
    }
  )
  return { push: (event: unknown) => push(event), stop }
}

const read = async (reader: ReadableStreamDefaultReader<Uint8Array>) => {
  const { value } = await reader.read()
  return new TextDecoder().decode(value)
}

beforeEach(() => {
  hub.subscribeToRoom.mockReset()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('formatSseEvent', () => {
  it('writes id, event name and a single data line', () => {
    expect(formatSseEvent(playback as never)).toBe(
      `id: 5\nevent: playback\ndata: ${JSON.stringify(playback)}\n\n`
    )
  })

  it('omits the id when the event has no revision', () => {
    const frame = formatSseEvent({ type: 'closed', data: null })
    expect(frame.startsWith('event: closed\n')).toBe(true)
    expect(frame).not.toContain('id:')
  })
})

describe('createPartyEventStream', () => {
  it('answers with event-stream headers that disable buffering', async () => {
    setup()
    const response = await createPartyEventStream({
      code: 'STR00001',
      signal: new AbortController().signal,
    })

    expect(response.headers.get('Content-Type')).toBe(
      'text/event-stream; charset=utf-8'
    )
    expect(response.headers.get('Cache-Control')).toBe('no-cache, no-transform')
    expect(response.headers.get('X-Accel-Buffering')).toBe('no')
    await response.body?.cancel()
  })

  it('sends the reconnect hint first, then the initial events', async () => {
    setup()
    const response = await createPartyEventStream({
      code: 'STR00002',
      signal: new AbortController().signal,
      getInitialEvents: async () => [playback as never],
    })
    const reader =
      response.body?.getReader() as ReadableStreamDefaultReader<Uint8Array>

    expect(await read(reader)).toBe('retry: 3000\n\n')
    expect(await read(reader)).toBe(formatSseEvent(playback as never))
    await reader.cancel()
  })

  it('subscribes before reading the initial state so no event is lost', async () => {
    const order: string[] = []
    hub.subscribeToRoom.mockImplementation(async () => {
      order.push('subscribe')
      return vi.fn().mockResolvedValue(undefined)
    })

    const response = await createPartyEventStream({
      code: 'STR00003',
      signal: new AbortController().signal,
      getInitialEvents: async () => {
        order.push('snapshot')
        return []
      },
    })

    expect(order).toEqual(['subscribe', 'snapshot'])
    await response.body?.cancel()
  })

  it('forwards live events as frames', async () => {
    const { push } = setup()
    const response = await createPartyEventStream({
      code: 'STR00004',
      signal: new AbortController().signal,
    })
    const reader =
      response.body?.getReader() as ReadableStreamDefaultReader<Uint8Array>
    await read(reader)

    push(playback)

    expect(await read(reader)).toBe(formatSseEvent(playback as never))
    await reader.cancel()
  })

  it('emits a keep-alive comment on a quiet connection', async () => {
    vi.useFakeTimers()
    setup()
    const response = await createPartyEventStream({
      code: 'STR00005',
      signal: new AbortController().signal,
    })
    const reader =
      response.body?.getReader() as ReadableStreamDefaultReader<Uint8Array>
    await read(reader)

    await vi.advanceTimersByTimeAsync(15_000)

    expect(await read(reader)).toBe(': keep-alive\n\n')
    await reader.cancel()
  })

  it('unsubscribes when the client aborts', async () => {
    const { stop } = setup()
    const controller = new AbortController()
    const response = await createPartyEventStream({
      code: 'STR00006',
      signal: controller.signal,
    })
    const reader =
      response.body?.getReader() as ReadableStreamDefaultReader<Uint8Array>
    await read(reader)

    controller.abort()
    await vi.waitFor(() => expect(stop).toHaveBeenCalledTimes(1))
    expect((await reader.read()).done).toBe(true)
  })

  it('unsubscribes when the consumer cancels the stream', async () => {
    const { stop } = setup()
    const response = await createPartyEventStream({
      code: 'STR00007',
      signal: new AbortController().signal,
    })

    await response.body?.cancel()

    await vi.waitFor(() => expect(stop).toHaveBeenCalledTimes(1))
  })

  it('ends the stream after a closed event', async () => {
    const { push, stop } = setup()
    const response = await createPartyEventStream({
      code: 'STR00008',
      signal: new AbortController().signal,
    })
    const reader =
      response.body?.getReader() as ReadableStreamDefaultReader<Uint8Array>
    await read(reader)

    push({ type: 'closed', data: null })

    expect(await read(reader)).toContain('event: closed')
    expect((await reader.read()).done).toBe(true)
    expect(stop).toHaveBeenCalledTimes(1)
  })
})
