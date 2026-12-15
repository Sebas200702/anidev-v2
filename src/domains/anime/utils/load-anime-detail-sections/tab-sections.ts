/**
 * Which secondary sections each detail tab renders.
 *
 * @module domains/anime/utils/load-anime-detail-sections/tab-sections
 */
import type { AnimeDetailTab } from '@anime/utils/anime-detail-tab'

/** A secondary source the loader can skip. */
export type DetailSectionKey =
  | 'characters'
  | 'staff'
  | 'media'
  | 'episodes'
  | 'related'
  | 'timeline'

/**
 * Sections each tab panel renders besides the full aggregate.
 *
 * @remarks
 * Overview summarizes characters, staff, media, related and the timeline;
 * episodes only render on their own tab. Music is part of the aggregate, so
 * its tab needs no extra section.
 */
export const TAB_SECTIONS: Record<AnimeDetailTab, readonly DetailSectionKey[]> =
  {
    overview: ['characters', 'staff', 'media', 'related', 'timeline'],
    timeline: ['timeline'],
    episodes: ['episodes'],
    characters: ['characters'],
    staff: ['staff'],
    music: [],
    media: ['media'],
    related: ['related'],
  }
