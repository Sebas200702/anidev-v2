/**
 * The room's event stream over a reconnecting WebSocket.
 *
 * @module domains/party/session/stream-ws
 * @remarks
 * Every connection starts with a fresh snapshot from the server, so a
 * reconnect needs no replay. Rules:
 * - A socket that never opens (blocked upgrade, proxy without WebSocket
 *   support, dev server) hands over to SSE for good.
 * - Close code 1012 (the server restarts) reconnects almost at once; any other
 *   drop backs off with jitter.
 * - Close code 1000 means the server ended the feed on purpose (room closed,
 *   you were removed): the SSE endpoint answers why, so it takes over.
 * - Three handshakes in a row refused after the socket worked before are
 *   probably a refusal (403/404 is invisible to `WebSocket`): SSE too.
 * - No frame for `WS_SILENCE_MS` (the server pings every 25 s) means a dead
 *   connection: it is closed and retried.
 */
import { backoffDelay } from './backoff'
import type { RoomEvent } from './event-types'
import type { StreamHandlers } from './stream-types'

export const WS_SILENCE_MS = 65_000
/** Longest a handshake may take: some proxies and `astro dev` never answer. */
export const WS_OPENING_MS = 5_000
export const WS_RESTART_CODE = 1012
export const WS_ENDED_CODE = 1000
const MAX_REFUSED_HANDSHAKES = 3
const RESTART_JITTER_MS = 250

const socketUrl = (code: string) => {
  const { protocol, host } = window.location
  return `${protocol === 'https:' ? 'wss:' : 'ws:'}//${host}/api/party-rooms/${code}/ws`
}

type Step = 'fall-back' | 'restart' | 'back-off'

/** What to do after a close: see the rules in the module remarks. */
const decide = (
  code: number,
  {
    opened,
    wasOpen,
    refused,
  }: { opened: boolean; wasOpen: boolean; refused: number }
): Step => {
  if (!opened) {
    return !wasOpen || refused >= MAX_REFUSED_HANDSHAKES
      ? 'fall-back'
      : 'back-off'
  }
  if (code === WS_ENDED_CODE) return 'fall-back'
  return code === WS_RESTART_CODE ? 'restart' : 'back-off'
}

const parse = (data: unknown): RoomEvent | undefined => {
  try {
    return JSON.parse(String(data)) as RoomEvent
  } catch {
    return undefined
  }
}

/**
 * Opens the WebSocket stream.
 *
 * @param fallBack - Called once when SSE must take over; the socket is closed
 * @returns How to close the stream
 */
export const openWebSocketStream = (
  code: string,
  handlers: StreamHandlers,
  fallBack: () => void
): (() => void) => {
  let socket: WebSocket | undefined
  let retry: ReturnType<typeof setTimeout> | undefined
  let silence: ReturnType<typeof setTimeout> | undefined
  let attempt = 0
  let refused = 0
  let wasOpen = false
  let isStopped = false

  const stop = () => {
    isStopped = true
    clearTimeout(retry)
    clearTimeout(silence)
    const closing = socket
    socket = undefined
    closing?.close()
  }
  const handOver = () => {
    if (isStopped) return
    stop()
    fallBack()
  }

  const connect = () => {
    const ws = new WebSocket(socketUrl(code))
    socket = ws
    let opened = false
    const watch = (limit = WS_SILENCE_MS) => {
      clearTimeout(silence)
      silence = setTimeout(() => ws.close(), limit)
    }
    watch(WS_OPENING_MS)
    ws.onopen = () => {
      opened = wasOpen = true
      attempt = refused = 0
      watch()
      handlers.onLive()
    }
    ws.onmessage = (message) => {
      watch()
      const event = parse(message.data)
      if (event && (event.type as string) !== 'ping') handlers.onEvent(event)
    }
    ws.onclose = (close) => {
      clearTimeout(silence)
      if (isStopped || socket !== ws) return
      if (!opened) refused += 1
      const step = decide(close.code, { opened, wasOpen, refused })
      if (step === 'fall-back') return handOver()
      handlers.onDropped()
      const delay =
        step === 'restart'
          ? Math.random() * RESTART_JITTER_MS
          : backoffDelay(attempt++)
      retry = setTimeout(connect, delay)
    }
  }

  connect()
  return stop
}
