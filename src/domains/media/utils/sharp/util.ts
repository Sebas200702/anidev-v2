/**
 * Process-wide sharp configuration.
 *
 * @module domains/media/utils/sharp
 */
import sharp from 'sharp'
import { IS_SHARP_CACHE_ENABLED, SHARP_CONCURRENCY } from '@media/constants'

sharp.concurrency(SHARP_CONCURRENCY)
sharp.cache(IS_SHARP_CACHE_ENABLED)

/**
 * The shared, configured `sharp` function.
 *
 * @remarks
 * Importing this module applies the libvips settings once per process.
 * Every sharp user must import it from here instead of from `'sharp'`.
 *
 * @see {@link SHARP_CONCURRENCY}
 * @see {@link IS_SHARP_CACHE_ENABLED}
 */
export { sharp }
