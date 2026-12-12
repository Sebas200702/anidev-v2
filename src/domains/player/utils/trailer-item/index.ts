/**
 * Public exports for the trailer-item util unit.
 *
 * @module domains/player/utils/trailer-item
 */
export type { TrailerInput, TrailerLinkFeedback } from './types'
export {
  buildYouTubeWatchUrl,
  createTrailerItem,
  getTrailerLinkFeedback,
  getTrailerPoster,
  isTrailerConnected,
} from './util'
