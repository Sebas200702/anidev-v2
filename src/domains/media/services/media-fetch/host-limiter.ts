/**
 * Per-host concurrency limiter (FIFO semaphore with a bounded queue wait).
 *
 * @module domains/media/services/media-fetch/host-limiter
 * @remarks
 * A slot covers only the upstream handshake: callers release it as soon as
 * response headers arrive (or the request fails), never while the body
 * streams to the client. A freed slot is handed straight to the oldest
 * waiter, so ordering is strict FIFO and `active` never exceeds the cap.
 */
import { UpstreamThrottledError } from '@media/errors'
import { HOST_MAX_CONCURRENT, HOST_QUEUE_TIMEOUT_MS } from './limits'

/** Frees a slot; calling it more than once is a no-op. */
export type HostSlotRelease = () => void

export interface HostLimiter {
  /**
   * Waits for a slot on `host`.
   *
   * @param host - Upstream host key
   * @param signal - Drops the request from the queue when aborted
   * @throws {UpstreamThrottledError} When the wait exceeds the queue timeout
   * @throws The signal's reason when it aborts first
   */
  acquire: (host: string, signal?: AbortSignal) => Promise<HostSlotRelease>
}

interface Waiter {
  grant: () => void
}

interface HostState {
  active: number
  queue: Waiter[]
}

export interface HostLimiterOptions {
  maxConcurrent?: number
  queueTimeoutMs?: number
}

/**
 * Creates an isolated limiter (tests build their own; the service shares {@link hostLimiter}).
 *
 * @param options - Concurrency cap and queue timeout
 */
export const createHostLimiter = ({
  maxConcurrent = HOST_MAX_CONCURRENT,
  queueTimeoutMs = HOST_QUEUE_TIMEOUT_MS,
}: HostLimiterOptions = {}): HostLimiter => {
  const hosts = new Map<string, HostState>()

  const makeRelease = (host: string, state: HostState): HostSlotRelease => {
    let released = false
    return () => {
      if (released) return
      released = true
      const next = state.queue.shift()
      if (next) {
        // Hand the slot over: `active` stays the same.
        next.grant()
        return
      }
      state.active -= 1
      if (state.active === 0 && hosts.get(host) === state) hosts.delete(host)
    }
  }

  const acquire = (
    host: string,
    signal?: AbortSignal
  ): Promise<HostSlotRelease> => {
    if (signal?.aborted) return Promise.reject(signal.reason)

    let state = hosts.get(host)
    if (!state) {
      state = { active: 0, queue: [] }
      hosts.set(host, state)
    }
    const hostState = state

    if (hostState.active < maxConcurrent) {
      hostState.active += 1
      return Promise.resolve(makeRelease(host, hostState))
    }

    return new Promise<HostSlotRelease>((resolve, reject) => {
      const detach = () => {
        clearTimeout(timer)
        signal?.removeEventListener('abort', onAbort)
        const index = hostState.queue.indexOf(waiter)
        if (index !== -1) hostState.queue.splice(index, 1)
      }
      const onAbort = () => {
        detach()
        reject(signal?.reason)
      }
      const timer = setTimeout(() => {
        detach()
        reject(
          new UpstreamThrottledError('Upstream host queue wait timed out', {
            host,
            waitedMs: queueTimeoutMs,
          })
        )
      }, queueTimeoutMs)
      const waiter: Waiter = {
        grant: () => {
          // Already dequeued by `shift`; only clear the timer and listener.
          clearTimeout(timer)
          signal?.removeEventListener('abort', onAbort)
          resolve(makeRelease(host, hostState))
        },
      }
      signal?.addEventListener('abort', onAbort, { once: true })
      hostState.queue.push(waiter)
    })
  }

  return { acquire }
}

/** Process-wide limiter shared by every raw media fetch. */
export const hostLimiter: HostLimiter = createHostLimiter()
