/**
 * Showcase entries for the anime detail-page content sections.
 *
 * @module domains/anime/showcase/entries-detail-sections
 * @remarks
 * Section nav, synopsis, cast, staff, themes and related. Each loads from the
 * detail-page services and falls back to the Cowboy Bebop fixtures.
 *
 * @see {@link module:domains/anime/showcase/entries-details}
 */
import AnimeCast from '@anime/components/anime-cast/anime-cast.astro'
import AnimeRelated from '@anime/components/anime-related/anime-related.astro'
import AnimeSectionNav from '@anime/components/anime-section-nav/anime-section-nav.astro'
import AnimeStaffList from '@anime/components/anime-staff-list/anime-staff-list.astro'
import AnimeSynopsis from '@anime/components/anime-synopsis/anime-synopsis.astro'
import AnimeThemes from '@anime/components/anime-themes/anime-themes.astro'
import { getDetailSections } from '@anime/components/anime-details/helpers'
import {
  animeCharactersFixture,
  animeFullFixture,
  animeMediaFixture,
  animeStaffFixture,
} from '@anime/fixtures'
import type { ShowcaseEntry } from '@components/showcase'
import { loadFromDetailPage } from './loaders-details'
import { charactersSchema, staffSchema } from './schemas'

const fixtureSections = getDetailSections({
  full: animeFullFixture,
  characters: animeCharactersFixture,
  staff: animeStaffFixture,
  media: animeMediaFixture,
})

/** The detail page's content sections, in page order. */
export const detailSectionEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'anime-section-nav',
    title: 'AnimeSectionNav',
    owner: 'anime',
    summary: 'Anchor links to the sections that actually render.',
    component: AnimeSectionNav,
    fixture: { sections: fixtureSections },
    load: loadFromDetailPage((page) => ({ sections: getDetailSections(page) })),
    controls: [{ name: 'sections', label: 'Sections (JSON)', kind: 'json' }],
    presets: [
      {
        label: 'failed sources',
        values: { sections: JSON.stringify(fixtureSections.slice(0, 1)) },
      },
    ],
  },
  {
    slug: 'anime-synopsis',
    title: 'AnimeSynopsis',
    owner: 'anime',
    summary: 'Overview section; measure capped near 72ch.',
    component: AnimeSynopsis,
    fixture: { synopsis: animeFullFixture.synopsis },
    load: loadFromDetailPage(({ full }) => ({ synopsis: full.synopsis })),
    controls: [{ name: 'synopsis', label: 'Synopsis', kind: 'text' }],
    presets: [{ label: 'one line', values: { synopsis: 'Bounty hunters.' } }],
  },
  {
    slug: 'anime-cast',
    title: 'AnimeCast',
    owner: 'anime',
    summary: 'Character cards with their Japanese voice actor.',
    component: AnimeCast,
    fixture: { characters: animeCharactersFixture },
    load: loadFromDetailPage(({ characters }) =>
      characters?.length ? { characters } : undefined
    ),
    controls: [
      { name: 'limit', label: 'Limit', kind: 'number' },
      {
        name: 'characters',
        label: 'Characters (JSON)',
        kind: 'json',
        schema: charactersSchema,
      },
    ],
    presets: [
      { label: 'truncated', values: { limit: '2' } },
      {
        label: 'no voice actors',
        values: {
          characters: JSON.stringify(
            animeCharactersFixture.map((character) => ({
              ...character,
              voiceActors: [],
              imageUrl: null,
            }))
          ),
        },
      },
    ],
  },
  {
    slug: 'anime-staff-list',
    title: 'AnimeStaffList',
    owner: 'anime',
    summary: 'Person rows with credited positions.',
    component: AnimeStaffList,
    fixture: { staff: animeStaffFixture },
    load: loadFromDetailPage(({ staff }) =>
      staff?.length ? { staff } : undefined
    ),
    controls: [
      { name: 'limit', label: 'Limit', kind: 'number' },
      {
        name: 'staff',
        label: 'Staff (JSON)',
        kind: 'json',
        schema: staffSchema,
      },
    ],
    presets: [{ label: 'truncated', values: { limit: '3' } }],
  },
  {
    slug: 'anime-themes',
    title: 'AnimeThemes',
    owner: 'anime',
    summary: 'Openings & endings with OP/ED labels; no player yet.',
    component: AnimeThemes,
    fixture: { music: animeFullFixture.music },
    load: loadFromDetailPage(({ full }) => ({ music: full.music })),
    controls: [{ name: 'music', label: 'Music (JSON)', kind: 'json' }],
    presets: [
      {
        label: 'openings only',
        values: {
          music: JSON.stringify({ ...animeFullFixture.music, endings: [] }),
        },
      },
    ],
  },
  {
    slug: 'anime-related',
    title: 'AnimeRelated',
    owner: 'anime',
    summary: 'Typographic cards linking related anime.',
    component: AnimeRelated,
    fixture: { relations: animeFullFixture.relations },
    load: loadFromDetailPage(({ full }) => ({ relations: full.relations })),
    controls: [{ name: 'relations', label: 'Relations (JSON)', kind: 'json' }],
  },
]
