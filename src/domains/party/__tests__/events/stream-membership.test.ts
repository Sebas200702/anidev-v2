import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const hub = vi.hoisted(() => ({ subscribeToRoom: vi.fn() }))
vi.mock('@party/events/hub', () => hub)

import { createPartyEventStream } from '@party/events/stream'

const setup = (
  isMember: () => Promise<boolean>,
  watch?: (close: () => void) => () => void
) => {
  let push: (event: unknown) => void = () => undefined
  const stop = vi.fn().mockResolvedValue(undefined)
  hub.subscribeToRoom.mockImplementation(
    async (_code: string, handler: (event: unknown) => void) => {
      push = handler
      return stop
    }
  )
  const response = createPartyEventStream({
    code: 'ABCD2345',
    signal: new AbortController().signal,
    userId: 'm',
    isMember,
    watch,
  })
  const reader = (response.body as ReadableStream<Uint8Array>).getReader()
  return { push: (event: unknown) => push(event), stop, reader }
}

const text = async (reader: ReadableStreamDefaultReader<Uint8Array>) => {
  const { value, done } = await reader.read()
  return done ? null : new TextDecoder().decode(value)
}

const pause = { type: 'command', revision: 3, data: { kind: 'pause' } }

beforeEach(() => hub.subscribeToRoom.mockReset())

describe('party event stream membership', () => {
  it('still delivers events to a member', async () => {
    const { push, reader } = setup(async () => true)
    expect(await text(reader)).toContain('retry:')
    await vi.waitFor(() => expect(hub.subscribeToRoom).toHaveBeenCalled())
    await new Promise((resolve) => setTimeout(resolve, 5))

    push(pause)

    expect(await text(reader)).toContain('event: command')
  })

  it('ends the stream on the user own left event and drops later events', async () => {
    const { push, stop, reader } = setup(async () => true)
    await text(reader)
    await new Promise((resolve) => setTimeout(resolve, 5))

    push({ type: 'members', data: { action: 'left', userId: 'm' } })
    push(pause)

    expect(await text(reader)).toBeNull()
    expect(stop).toHaveBeenCalled()
  })

  it('asks about the membership once, not before every event', async () => {
    const isMember = vi.fn().mockResolvedValue(true)
    const { push, reader } = setup(isMember)
    await text(reader)
    await new Promise((resolve) => setTimeout(resolve, 5))
    for (let index = 0; index < 5; index++) push(pause)
    expect(await text(reader)).toContain('event: command')
    expect(isMember).toHaveBeenCalledTimes(1)
  })

  it('counts as presence while it is open', async () => {
    const unwatch = vi.fn()
    const watch = vi.fn((_close: () => void) => unwatch)
    const { reader } = setup(async () => true, watch)
    await text(reader)
    await vi.waitFor(() => expect(watch).toHaveBeenCalled())
    watch.mock.calls[0]?.[0]()
    expect(await text(reader)).toBeNull()
    expect(unwatch).toHaveBeenCalled()
  })

  it('leaves nothing behind when it drops while being set up', async () => {
    const abort = new AbortController()
    const stop = vi.fn().mockResolvedValue(undefined)
    hub.subscribeToRoom.mockImplementation(async () => {
      abort.abort()
      return stop
    })
    const unwatch = vi.fn()
    createPartyEventStream({
      code: 'ABCD2345',
      signal: abort.signal,
      watch: () => unwatch,
    })
    await vi.waitFor(() => expect(stop).toHaveBeenCalled())
    expect(unwatch).toHaveBeenCalled()
  })

  it('does not deliver a command to a user who is no longer a member', async () => {
    const { push, stop, reader } = setup(async () => false)
    await text(reader)
    await new Promise((resolve) => setTimeout(resolve, 5))

    push(pause)

    expect(await text(reader)).toBeNull()
    expect(stop).toHaveBeenCalled()
  })
})
