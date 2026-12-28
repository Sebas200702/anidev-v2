/**
 * Public exports for the detail-page information aside.
 *
 * @module domains/anime/components/anime-info-aside
 */

export { default as AnimeInfoAside } from './anime-info-aside.astro'
export {
  buildInfoRows,
  formatAiredRange,
  getTagLinks,
  getStudioLinks,
} from './helpers'
export { buildAnimeInfoGroups, type AnimeInfoOptions } from './groups'
export type { InfoLink, InfoRow } from './types'
