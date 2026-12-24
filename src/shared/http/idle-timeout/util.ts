/**
 * Cuts a relayed body that stopped sending.
 *
 * @module shared/http/idle-timeout/util
 * @remarks
 * An upstream can answer its headers and then go silent half-way. Without a
 * limit the viewer's player waits for that request for minutes; cut, it asks
 * again at once. Only the wait for the next chunk counts, never the total, so
 * a slow connection is not punished, nor is a player that paused reading.
 */

/** Silence after which a body counts as dead. */
export const BODY_IDLE_TIMEOUT_MS = 8000

/**
 * Relays `stream`, failing once it sends nothing for `idleMs`.
 *
 * @param stream - Upstream body
 * @param idleMs - Defaults to {@link BODY_IDLE_TIMEOUT_MS}
 */
export const withIdleTimeout = (
  stream: ReadableStream<Uint8Array>,
  idleMs: number = BODY_IDLE_TIMEOUT_MS
): ReadableStream<Uint8Array> => {
  const reader = stream.getReader()
  return new ReadableStream<Uint8Array>(
    {
      async pull(controller) {
        let timer: ReturnType<typeof setTimeout> | undefined
        const silence = new Promise<never>((_, reject) => {
          timer = setTimeout(
            () => reject(new Error('Upstream body went idle')),
            idleMs
          )
        })
        try {
          const { done, value } = await Promise.race([reader.read(), silence])
          if (done) controller.close()
          else controller.enqueue(value)
        } catch (error) {
          void reader.cancel(error).catch(() => {})
          controller.error(error)
        } finally {
          clearTimeout(timer)
        }
      },
      cancel: (reason) => reader.cancel(reason),
    },
    // Reads only when asked: the clock never runs for a reader that paused.
    { highWaterMark: 0 }
  )
}
