/**
 * Public exports for the detail-page information aside.
 *
 * @module domains/anime/components/anime-info-aside
 */

export { default as AnimeInfoAside } from './anime-info-aside.astro'
export {
  buildInfoRows,
  formatAiredRange,
  getGenreLinks,
  getStudioLinks,
} from './helpers'
export type { GenreChip, InfoLink, InfoRow } from './types'
