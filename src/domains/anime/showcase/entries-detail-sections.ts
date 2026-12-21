/**
 * Showcase entries for the anime detail-page content sections.
 *
 * @module domains/anime/showcase/entries-detail-sections
 * @remarks
 * Tab bar, synopsis, cast, staff and themes. Each loads from the detail-page
 * services and falls back to the Cowboy Bebop fixtures. Sections render
 * their full tab by default; the "overview summary" preset sets `limit` +
 * `viewAllHref` the way the Overview tab does.
 *
 * @see {@link module:domains/anime/showcase/entries-details}
 */
import AnimeCast from '@anime/components/anime-cast/anime-cast.astro'
import { getDetailSections } from '@anime/components/anime-details/helpers'
import AnimeSectionNav from '@anime/components/anime-section-nav/anime-section-nav.astro'
import AnimeStaffList from '@anime/components/anime-staff-list/anime-staff-list.astro'
import AnimeSynopsis from '@anime/components/anime-synopsis/anime-synopsis.astro'
import { ANIME_DETAIL_TABS as TABS } from '@anime/utils/anime-detail-tab'
import {
  animeCharactersFixture,
  animeFullFixture,
  animeStaffFixture,
} from '@anime/fixtures'
import type { ShowcaseEntry } from '@components/showcase'
import { loadFromDetailPage } from './loaders-details'
import { charactersSchema, staffSchema } from './schemas'
import {
  fixtureSections,
  malId,
  slug,
  summaryControls,
  summaryOf,
} from './entries-detail-summary'
import { detailTimelineEntries } from './entries-detail-timeline'

/** The detail page's content sections, in page order. */
export const detailSectionEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'anime-section-nav',
    title: 'AnimeSectionNav',
    owner: 'anime',
    summary: 'Tab bar: links to tab URLs, swapped lazily from partials.',
    component: AnimeSectionNav,
    fixture: { sections: fixtureSections, activeTab: 'overview', malId, slug },
    load: loadFromDetailPage((page) => {
      const { malId, slug } = page.details
      const sections = getDetailSections(page)
      return { sections, activeTab: 'overview', malId, slug }
    }),
    controls: [
      { name: 'activeTab', label: 'Tab', kind: 'select', options: TABS },
      { name: 'sections', label: 'Tabs (JSON)', kind: 'json' },
    ],
    presets: [{ label: 'staff tab active', values: { activeTab: 'staff' } }],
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
      ...summaryControls,
      {
        name: 'characters',
        label: 'Characters (JSON)',
        kind: 'json',
        schema: charactersSchema,
      },
    ],
    presets: [summaryOf('characters')],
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
      ...summaryControls,
      {
        name: 'staff',
        label: 'Staff (JSON)',
        kind: 'json',
        schema: staffSchema,
      },
    ],
    presets: [summaryOf('staff')],
  },
  ...detailTimelineEntries,
]
