/**
 * Waiting for an `<audio>` element to become playable.
 *
 * @module domains/player/engines/audio/ready
 */

const abortError = () => new DOMException('Load aborted', 'AbortError')

/**
 * Resolves on `canplay`, rejects on `error` or when `signal` aborts.
 *
 * @param audio - Element whose source was just set
 * @param signal - Cancels the wait with an `AbortError`
 */
export const waitUntilReady = (audio: HTMLAudioElement, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const done = (callback: () => void) => {
      for (const type of ['canplay', 'error'])
        audio.removeEventListener(type, onEvent)
      signal.removeEventListener('abort', onAbort)
      callback()
    }
    const onEvent = (event: Event) =>
      done(() =>
        event.type === 'error' ? reject(new Error('audio-error')) : resolve()
      )
    const onAbort = () => done(() => reject(abortError()))
    if (signal.aborted) return reject(abortError())
    audio.addEventListener('canplay', onEvent)
    audio.addEventListener('error', onEvent)
    signal.addEventListener('abort', onAbort)
  })

/** Resolves after `ms`, or at once when `signal` aborts. */
export const pause = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve) => {
    const done = () => {
      clearTimeout(timer)
      signal.removeEventListener('abort', done)
      resolve()
    }
    const timer = setTimeout(done, ms)
    signal.addEventListener('abort', done)
  })

/** Whether `error` is the element's own `error` event (worth a retry). */
export const isElementError = (error: unknown) =>
  error instanceof Error && error.message === 'audio-error'
