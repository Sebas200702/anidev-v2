/**
 * Sharp concurrency, queue and width-bucket limits for the image optimizer.
 * Re-exported from `./constants`.
 *
 * @module domains/media/optimization-limits
 */

/**
 * libvips threads used per image operation (`sharp.concurrency`).
 *
 * @remarks
 * libvips defaults to one thread per core for every image, so a few
 * concurrent `/media` misses saturate a small shared VPS. One thread per image
 * keeps the CPU bounded; parallelism comes from concurrent requests instead.
 */
export const SHARP_CONCURRENCY = 1

/**
 * Whether libvips keeps its in-memory operation cache (`sharp.cache`).
 *
 * @remarks
 * Disabled: optimized outputs are already cached in Dragonfly, so the libvips
 * cache only duplicates them in process memory (RSS) without extra hits.
 */
export const IS_SHARP_CACHE_ENABLED = false

/**
 * Image optimizations (Sharp decode + encode) allowed to run at once.
 *
 * @remarks
 * Extra cache misses wait in a FIFO queue instead of competing for the CPU,
 * so a gallery of hundreds of images cannot starve the app. Each one still
 * uses {@link SHARP_CONCURRENCY} libvips thread.
 */
export const MAX_CONCURRENT_OPTIMIZATIONS = 4

/**
 * Optimizations allowed to wait for a slot before new cache misses are served
 * unoptimized.
 *
 * @remarks
 * Each job takes ~50-300 ms, so 48 waiting jobs bound the wait to a few
 * seconds on 4 slots: shorter than re-downloading a 0.5-2 MB original on
 * mobile. Past this depth (a cold burst) a miss for a non-tiny width is served
 * the original bytes, `no-store` and never cached.
 */
export const MAX_OPTIMIZATION_QUEUE = 48

/** Resizes waiting on a lane past which a miss is answered with no work. */
export const MAX_OPTIMIZATION_BACKLOG = 128

/**
 * Widths (px) at or below this are blur-up/thumbnail placeholders: they never
 * degrade to the original and run on their own small lane so a burst of big
 * resizes cannot starve them.
 */
export const SMALL_IMAGE_MAX_WIDTH = 64

/** Resizes to {@link SMALL_IMAGE_MAX_WIDTH} or less allowed at once (own lane). */
export const MAX_CONCURRENT_SMALL_OPTIMIZATIONS = 2

/** Cache-Control for degraded (unoptimized) fallbacks: never stored anywhere. */
export const DEGRADED_CACHE_CONTROL = 'no-store'

/** Largest original (bytes) that may be served unoptimized on queue overflow. */
export const MAX_DEGRADED_ORIGINAL_BYTES = 2 * 1024 * 1024

/**
 * Widths (px) an optimized image is snapped up to.
 *
 * @remarks
 * Arbitrary `w` values each create a distinct cached variant and a fresh
 * Sharp run. Rounding up to the next bucket (the same set the client uses
 * for `srcset`, plus the 16 px blur-up and a few small sizes) bounds the
 * number of variants per image. Widths above the last bucket are kept.
 */
export const OPTIMIZE_WIDTH_BUCKETS = [
  16, 32, 64, 96, 160, 240, 320, 480, 640, 960, 1280, 1440, 1920, 2048,
] as const
