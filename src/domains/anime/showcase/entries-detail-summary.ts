/**
 * Showcase entries for the anime detail summary sections.
 *
 * @module domains/anime/showcase/entries-detail-summary
 */
import { getDetailSections } from '@anime/components/anime-details/helpers'
import {
  buildAnimeTabHref,
  OVERVIEW_SUMMARY_LIMITS,
} from '@anime/utils/anime-detail-tab'
import {
  animeCharactersFixture,
  animeDetailsFixture,
  animeEpisodesFixture,
  animeFullFixture,
  animeMediaFixture,
  animeRelatedFixture,
  animeStaffFixture,
} from '@anime/fixtures'
import type { ShowcaseControl } from '@components/showcase'

export const { malId, slug } = animeDetailsFixture
export const fixtureSections = getDetailSections({
  full: animeFullFixture,
  episodes: animeEpisodesFixture,
  characters: animeCharactersFixture,
  staff: animeStaffFixture,
  media: animeMediaFixture,
  related: animeRelatedFixture,
})

/** Preset: a section as the Overview summary renders it. */
export const summaryOf = (tab: keyof typeof OVERVIEW_SUMMARY_LIMITS) => ({
  label: 'overview summary',
  values: {
    limit: String(OVERVIEW_SUMMARY_LIMITS[tab]),
    viewAllHref: buildAnimeTabHref({ malId, slug, tab }),
  },
})

export const summaryControls: ShowcaseControl[] = [
  { name: 'limit', label: 'Limit (Overview summary)', kind: 'number' },
  { name: 'viewAllHref', label: 'View all href', kind: 'text' },
]
