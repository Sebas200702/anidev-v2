/**
 * Types of the character page loader.
 *
 * @module domains/people/utils/load-character-sections/types
 */
import type { AnimeMediaItem } from '@anime/types'
import type {
  AppearanceCounts,
  CastRole,
  CharacterAppearance,
} from '@people/types'

/** Secondary data of the character page; empty when a source failed. */
export interface CharacterSections {
  /** Works to list: the first few on Overview, one page on the tab. */
  appearances: CharacterAppearance[]
  /** Every appearance of the character. */
  total: number
  /** Most important role of the character (main roles sort first). */
  role: CastRole | undefined
  counts: AppearanceCounts | null
  /** Stored images; drives the Media tab and the Overview preview. */
  media: AnimeMediaItem[]
  /** Banner of the hero; absent when no anime artwork exists. */
  backdropUrl?: string
  /** 1-based page of the Appearances tab. */
  page: number
}
