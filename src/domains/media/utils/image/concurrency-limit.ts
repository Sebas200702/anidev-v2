/**
 * Bounded concurrency for CPU-heavy image work.
 *
 * @module domains/media/utils/image/concurrency-limit
 * @remarks
 * A gallery can miss the cache for hundreds of images at once. Sharp already
 * runs off the event loop, but every decode/encode competes for the same
 * cores as the app itself, so unbounded parallelism pins the CPU. This FIFO
 * limiter lets at most {@link MAX_CONCURRENT_OPTIMIZATIONS} run at a time and
 * queues the rest (cache hits never reach it).
 */
import {
  MAX_CONCURRENT_OPTIMIZATIONS,
  MAX_CONCURRENT_SMALL_OPTIMIZATIONS,
  MAX_OPTIMIZATION_BACKLOG,
  MAX_OPTIMIZATION_QUEUE,
  SMALL_IMAGE_MAX_WIDTH,
} from '@media/constants'

/**
 * Creates a FIFO limiter that runs at most `limit` tasks at once.
 *
 * @param limit - Maximum simultaneous tasks (values below 1 are treated as 1)
 * @returns A `run` function wrapping a task (it resolves/rejects with the
 * task's outcome), with `active()` and `pending()` depth probes
 */
export const createConcurrencyLimiter = (limit: number) => {
  const max = Math.max(1, Math.floor(limit))
  let active = 0
  const waiting: Array<() => void> = []

  const release = () => {
    active -= 1
    waiting.shift()?.()
  }

  const run = async <T>(task: () => Promise<T>): Promise<T> => {
    if (active >= max) {
      await new Promise<void>((resolve) => waiting.push(resolve))
    }
    active += 1
    try {
      return await task()
    } finally {
      release()
    }
  }

  return Object.assign(run, {
    /** Tasks running right now. */
    active: () => active,
    /** Tasks waiting for a slot. */
    pending: () => waiting.length,
  })
}

/** Process-wide limiter shared by every image optimization. */
export const runOptimization = createConcurrencyLimiter(
  MAX_CONCURRENT_OPTIMIZATIONS
)

/**
 * Separate lane for tiny resizes (blur-up placeholders, small thumbnails) so
 * they never wait behind big decodes. Bounded: 2 extra slots at most.
 */
export const runSmallOptimization = createConcurrencyLimiter(
  MAX_CONCURRENT_SMALL_OPTIMIZATIONS
)

/**
 * Tells whether the optimization queue is long enough that a new miss should
 * skip Sharp and serve the original bytes instead of waiting.
 *
 * @returns `true` when {@link MAX_OPTIMIZATION_QUEUE} or more tasks are waiting
 */
export const isOptimizationQueueFull = (): boolean =>
  runOptimization.pending() >= MAX_OPTIMIZATION_QUEUE

/**
 * Tells whether the lane a resize of `width` would wait on is too long to
 * join at all: the queue never grows past {@link MAX_OPTIMIZATION_BACKLOG}.
 */
export const isOptimizationBacklogFull = (width?: number): boolean => {
  const isSmall = !!width && width > 0 && width <= SMALL_IMAGE_MAX_WIDTH
  const lane = isSmall ? runSmallOptimization : runOptimization
  return lane.pending() >= MAX_OPTIMIZATION_BACKLOG
}
