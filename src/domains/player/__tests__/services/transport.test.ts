import { describe, expect, it, vi } from 'vitest'
import { LocalTransport } from '@player/services/transport'
import { command } from '@player/__tests__/helpers/queue'

describe('LocalTransport', () => {
  it('applies a sent command immediately', () => {
    const apply = vi.fn()
    const transport = new LocalTransport(apply)
    const sent = command({ type: 'clear' })
    transport.send(sent)
    expect(apply).toHaveBeenCalledExactlyOnceWith(sent)
  })

  it('never emits remote commands and unsubscribes cleanly', () => {
    const listener = vi.fn()
    const transport = new LocalTransport(vi.fn())
    const unsubscribe = transport.onRemote(listener)
    transport.send(command({ type: 'clear' }))
    unsubscribe()
    expect(listener).not.toHaveBeenCalled()
  })
})
