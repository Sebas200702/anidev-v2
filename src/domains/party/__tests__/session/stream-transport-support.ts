/**
 * Fake `WebSocket` and `EventSource` for the stream tests.
 *
 * @module domains/party/__tests__/session/stream-transport-support
 */
import { vi } from 'vitest'

export class FakeWebSocket {
  static instances: FakeWebSocket[] = []
  onopen: (() => void) | null = null
  onmessage: ((message: { data: string }) => void) | null = null
  onclose: ((event: { code: number }) => void) | null = null
  close = vi.fn()
  constructor(readonly url: string) {
    FakeWebSocket.instances.push(this)
  }
  open() {
    this.onopen?.()
  }
  receive(data: unknown) {
    this.onmessage?.({
      data: typeof data === 'string' ? data : JSON.stringify(data),
    })
  }
  drop(code = 1006) {
    this.onclose?.({ code })
  }
}

export class FakeEventSource {
  static instances: FakeEventSource[] = []
  static CLOSED = 2
  readyState = 0
  onopen: (() => void) | null = null
  onerror: (() => void) | null = null
  listeners = new Map<string, (message: { data: string }) => void>()
  close = vi.fn()
  constructor(readonly url: string) {
    FakeEventSource.instances.push(this)
  }
  addEventListener(name: string, handler: (message: { data: string }) => void) {
    this.listeners.set(name, handler)
  }
}

export const installTransports = () => {
  FakeWebSocket.instances = []
  FakeEventSource.instances = []
  vi.stubGlobal('WebSocket', FakeWebSocket)
  vi.stubGlobal('EventSource', FakeEventSource)
  vi.stubGlobal('window', {
    location: { protocol: 'https:', host: 'anidev.test' },
  })
}

export const makeHandlers = () => ({
  onEvent: vi.fn(),
  onLive: vi.fn(),
  onDropped: vi.fn(),
  onRefused: vi.fn(),
})

export const lastSocket = () => FakeWebSocket.instances.at(-1) as FakeWebSocket
