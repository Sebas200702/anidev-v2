/**
 * The bytes one listener gets, as fast as they take them.
 *
 * @module domains/media/services/music-store/listener-stream
 */

export interface ListenerStreamOptions {
  start: number
  end: number
  /** Next bytes from `at`; `undefined` when the listener left meanwhile. */
  next: (at: number) => Promise<Uint8Array | undefined>
  /** The listener is done; `isEarly` when they closed halfway. */
  onLeave: (isEarly: boolean) => void
}

/** Creates the stream of `[start, end)`. */
export const createListenerStream = ({
  start,
  end,
  next,
  onLeave,
}: ListenerStreamOptions): ReadableStream<Uint8Array> => {
  let at = start
  return new ReadableStream<Uint8Array>(
    {
      async pull(controller) {
        try {
          const bytes = await next(at)
          if (!bytes) return
          controller.enqueue(bytes)
          at += bytes.byteLength
          if (at < end) return
          controller.close()
          onLeave(false)
        } catch (error) {
          onLeave(false)
          controller.error(error)
        }
      },
      cancel: () => onLeave(true),
    },
    { highWaterMark: 0 }
  )
}
