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
import AnimeMusic from '@anime/components/anime-music/anime-music.astro'
import AnimeTimeline from '@anime/components/anime-timeline/anime-timeline.astro'
import AnimeTimelineSummary from '@anime/components/anime-timeline-summary/anime-timeline-summary.astro'
import AnimeWatchOrder from '@anime/components/anime-watch-order/anime-watch-order.astro'
import {
  ANIME_DETAIL_TABS as TABS,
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
  animeTimelineFixture,
  animeWatchOrderFixture,
} from '@anime/fixtures'
import type { ShowcaseControl, ShowcaseEntry } from '@components/showcase'
import { loadFromDetailPage } from './loaders-details'
import { charactersSchema, staffSchema } from './schemas'

const { malId, slug } = animeDetailsFixture
const fixtureSections = getDetailSections({
  full: animeFullFixture,
  episodes: animeEpisodesFixture,
  characters: animeCharactersFixture,
  staff: animeStaffFixture,
  media: animeMediaFixture,
  related: animeRelatedFixture,
})

/** Preset: a section as the Overview summary renders it. */
const summaryOf = (tab: keyof typeof OVERVIEW_SUMMARY_LIMITS) => ({
  label: 'overview summary',
  values: {
    limit: String(OVERVIEW_SUMMARY_LIMITS[tab]),
    viewAllHref: buildAnimeTabHref({ malId, slug, tab }),
  },
})

const summaryControls: ShowcaseControl[] = [
  { name: 'limit', label: 'Limit (Overview summary)', kind: 'number' },
  { name: 'viewAllHref', label: 'View all href', kind: 'text' },
]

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
  {
    slug: 'anime-music',
    title: 'AnimeMusic',
    owner: 'anime',
    summary: 'Openings & endings; Overview links "View all" to the Music tab.',
    component: AnimeMusic,
    fixture: { music: animeFullFixture.music },
    load: loadFromDetailPage(({ full }) => ({ music: full.music })),
    controls: [
      ...summaryControls,
      { name: 'music', label: 'Music (JSON)', kind: 'json' },
    ],
    presets: [summaryOf('music')],
  },
  {
    slug: 'anime-watch-order',
    title: 'AnimeWatchOrder',
    owner: 'anime',
    summary:
      'Franchise seasons/parts/movies in airing order, labeled by premiere; compact disclosure on the watch page (the detail page uses the timeline).',
    component: AnimeWatchOrder,
    fixture: { entries: animeWatchOrderFixture },
    controls: [
      {
        name: 'variant',
        label: 'Variant',
        kind: 'select',
        options: ['section', 'compact'],
      },
      { name: 'open', label: 'Open (compact)', kind: 'boolean' },
      { name: 'entries', label: 'Entries (JSON)', kind: 'json' },
    ],
    presets: [
      { label: 'watch page', values: { variant: 'compact', open: 'true' } },
    ],
  },
  {
    slug: 'anime-timeline-summary',
    title: 'AnimeTimelineSummary',
    owner: 'anime',
    summary:
      'Overview block: progress bar, three rows around the current title, branches and a link to the Timeline tab.',
    component: AnimeTimelineSummary,
    fixture: {
      timeline: animeTimelineFixture,
      fullHref: buildAnimeTabHref({ malId, slug, tab: 'timeline' }),
    },
    load: loadFromDetailPage(({ timeline }) =>
      timeline
        ? {
            timeline,
            fullHref: buildAnimeTabHref({ malId, slug, tab: 'timeline' }),
          }
        : undefined
    ),
    controls: [
      { name: 'timeline', label: 'Timeline (JSON)', kind: 'json' },
      { name: 'fullHref', label: 'Full timeline href', kind: 'text' },
    ],
  },
  {
    slug: 'anime-timeline',
    title: 'AnimeTimeline',
    owner: 'anime',
    summary:
      'Timeline tab: vertical rail of the main path with side stories (solid) and alternatives (dashed) attached to their anchor.',
    component: AnimeTimeline,
    fixture: { timeline: animeTimelineFixture },
    load: loadFromDetailPage(({ timeline }) =>
      timeline ? { timeline } : undefined
    ),
    controls: [{ name: 'timeline', label: 'Timeline (JSON)', kind: 'json' }],
  },
]
