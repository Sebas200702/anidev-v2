/**
 * Public exports for the franchise watch-order component.
 *
 * @module domains/anime/components/anime-watch-order
 */

export { default as AnimeWatchOrder } from './anime-watch-order.astro'
export { default as AnimeWatchOrderLink } from './watch-order-link.astro'
export {
  formatWatchOrderPosition,
  getWatchOrderMeta,
  getWatchOrderProgress,
  getWatchOrderShortLabel,
  toWatchPathEntries,
} from './helpers'
