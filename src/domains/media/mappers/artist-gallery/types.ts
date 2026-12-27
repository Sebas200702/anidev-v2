/**
 * Types of the artist gallery mapper.
 *
 * @module domains/media/mappers/artist-gallery/types
 */
import type { MediaAsset } from '@media/types/media-types'

/** Images of the staff row an artist is linked to. */
export interface LinkedStaffMedia {
  /** MyAnimeList person id. */
  malId: number
  /** Rows of the person, ordered by priority then id. */
  assets: MediaAsset[]
}
