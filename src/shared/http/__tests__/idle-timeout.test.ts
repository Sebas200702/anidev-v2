/**
 * A relayed body that stops half-way is cut instead of hanging.
 *
 * @module shared/http/__tests__/idle-timeout
 */
import { withIdleTimeout } from '@http/idle-timeout'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

const bytes = (...values: number[]) => new Uint8Array(values)

const setup = () => {
  const cancel = vi.fn()
  let source!: ReadableStreamDefaultController<Uint8Array>
  const upstream = new ReadableStream<Uint8Array>({
    start(controller) {
      source = controller
    },
    cancel,
  })
  const reader = withIdleTimeout(upstream, 1000).getReader()
  return { cancel, reader, source }
}

describe('withIdleTimeout', () => {
  it('relays every byte and the end', async () => {
    const { reader, source } = setup()
    source.enqueue(bytes(1, 2))
    source.close()
    expect((await reader.read()).value).toEqual(bytes(1, 2))
    expect((await reader.read()).done).toBe(true)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('cuts a body that sends nothing for too long', async () => {
    const { cancel, reader, source } = setup()
    source.enqueue(bytes(1))
    await reader.read()
    const next = expect(reader.read()).rejects.toThrow('idle')
    await vi.advanceTimersByTimeAsync(1000)
    await next
    expect(cancel).toHaveBeenCalled()
  })

  it('lets a slow body through, however long it takes in all', async () => {
    const { reader, source } = setup()
    for (let count = 0; count < 5; count++) {
      const read = reader.read()
      await vi.advanceTimersByTimeAsync(900)
      source.enqueue(bytes(count))
      expect((await read).value).toEqual(bytes(count))
    }
  })

  it('does not count the time nobody asks for more', async () => {
    const { cancel, reader, source } = setup()
    source.enqueue(bytes(1))
    await reader.read()
    await vi.advanceTimersByTimeAsync(60_000)
    expect(cancel).not.toHaveBeenCalled()
    source.enqueue(bytes(2))
    expect((await reader.read()).value).toEqual(bytes(2))
  })

  it('stops the upstream when the viewer leaves', async () => {
    const { cancel, reader } = setup()
    await reader.cancel('gone')
    expect(cancel).toHaveBeenCalledWith('gone')
  })
})
