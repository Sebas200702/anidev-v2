/**
 * Showcase entries for the anime detail-page components.
 *
 * @module domains/anime/showcase/entries-details
 * @remarks
 * Every entry loads from the same services the detail page uses (via
 * {@link loadDetailPage}) and falls back to the Cowboy Bebop fixtures. JSON
 * controls accept `null` for secondary sources, which reproduces a failed
 * source (the section disappears).
 *
 * @see {@link module:domains/anime/showcase/entries}
 */
import AnimeDetails from '@anime/components/anime-details/anime-details.astro'
import AnimeHero from '@anime/components/anime-hero/anime-hero.astro'
import { pickHeroLogoUrl } from '@anime/components/anime-hero/helpers'
import {
  animeCharactersFixture,
  animeDetailsFixture,
  animeFullFixture,
  animeMediaFixture,
  animeRelatedFixture,
  animeStaffFixture,
} from '@anime/fixtures'
import { ANIME_STATUSES } from '@anime/constants'
import { ANIME_DETAIL_TABS } from '@anime/utils/anime-detail-tab'
import type { ShowcaseEntry } from '@components/showcase'
import { detailMediaEntries } from './entries-detail-media'
import { detailSectionEntries } from './entries-detail-sections'
import { loadDetailPage, loadFromDetailPage } from './loaders-details'
import { charactersSchema, mediaSchema, staffSchema } from './schemas'

const pageFixture = {
  details: animeDetailsFixture,
  full: animeFullFixture,
  characters: animeCharactersFixture,
  staff: animeStaffFixture,
  media: animeMediaFixture,
  related: animeRelatedFixture,
}

/** Detail-page composer, its hero, then every section's own entry. */
export const animeDetailEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'anime-details',
    title: 'AnimeDetails',
    owner: 'anime',
    summary:
      'Full detail page: hero, tab bar, active tab panel (Overview summary or one full section) and sticky aside; failed sources hide their tab.',
    component: AnimeDetails,
    fixture: pageFixture,
    load: loadDetailPage,
    controls: [
      { name: 'tab', label: 'Tab', kind: 'select', options: ANIME_DETAIL_TABS },
      { name: 'details.title', label: 'Title', kind: 'text' },
      { name: 'full.score', label: 'Score', kind: 'number' },
      { name: 'full.synopsis', label: 'Synopsis', kind: 'text' },
      {
        name: 'characters',
        label: 'Characters (JSON)',
        kind: 'json',
        schema: charactersSchema,
        placeholder: 'null',
      },
      {
        name: 'staff',
        label: 'Staff (JSON)',
        kind: 'json',
        schema: staffSchema,
        placeholder: 'null',
      },
      {
        name: 'media',
        label: 'Media (JSON)',
        kind: 'json',
        schema: mediaSchema,
        placeholder: 'null',
      },
    ],
    presets: [
      { label: 'characters tab', values: { tab: 'characters' } },
      {
        label: 'secondary sources failed',
        values: { characters: 'null', staff: 'null', media: 'null' },
      },
      { label: 'no synopsis', values: { 'full.synopsis': '' } },
      { label: 'unscored', values: { 'full.score': '0' } },
    ],
  },
  {
    slug: 'anime-hero',
    title: 'AnimeHero',
    owner: 'anime',
    summary:
      'Banner, overlapping poster, logo or display title, actions and score box.',
    component: AnimeHero,
    fixture: { details: animeDetailsFixture, full: animeFullFixture },
    load: loadFromDetailPage(({ details, full, media }) => ({
      details,
      full,
      logoUrl: pickHeroLogoUrl(media),
    })),
    controls: [
      { name: 'details.title', label: 'Title', kind: 'text' },
      { name: 'full.type', label: 'Type', kind: 'text' },
      { name: 'full.season', label: 'Season', kind: 'text' },
      {
        name: 'full.status',
        label: 'Status',
        kind: 'select',
        options: ANIME_STATUSES,
      },
      { name: 'full.score', label: 'Score', kind: 'number' },
      { name: 'full.rank', label: 'Rank', kind: 'number' },
      { name: 'details.bannerImageUrl', label: 'Banner URL', kind: 'text' },
      { name: 'logoUrl', label: 'Logo URL (empty = no logo)', kind: 'text' },
    ],
    presets: [
      { label: 'without logo', values: { logoUrl: '' } },
      { label: 'broken logo', values: { logoUrl: '/media/broken-logo.png' } },
      { label: 'unscored', values: { 'full.score': '0' } },
      { label: 'unknown season', values: { 'full.season': 'Unknown' } },
      {
        label: 'long title',
        values: {
          'details.title':
            'Kono Subarashii Sekai ni Shukufuku wo! Kurenai Densetsu',
        },
      },
    ],
  },
  ...detailMediaEntries,
  ...detailSectionEntries,
]
