/**
 * @module @music/types
 * @remarks Barrel exports for music domain TypeScript types, including Drizzle-derived
 * database row shapes and Zod-inferred API payload types.
 * @see {@link ./music-details-types} for {@link MusicDetails} and nested API types
 * @see {@link ./music-db-types} for database row aliases
 * @example
 * ```typescript
 * import type { MusicDetails, MusicDB } from '@music/types'
 * ```
 */
export * from './artist-card-types'
export * from './artist-detail-types'
export * from './music-card-types'
export * from './music-db-types'
export * from './music-details-types'
export * from './music-list-types'
export type {
  AnimeThemeLine,
  AnimeThemeSet,
  MusicLanding,
  ThemeYear,
} from './music-landing.d-types'
