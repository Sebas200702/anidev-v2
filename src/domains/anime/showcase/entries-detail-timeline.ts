/**
 * Showcase entries for the anime timeline, music and watch-order sections.
 *
 * @module domains/anime/showcase/entries-detail-timeline
 */
import AnimeMusic from '@anime/components/anime-music/anime-music.astro'
import AnimeTimeline from '@anime/components/anime-timeline/anime-timeline.astro'
import AnimeTimelineSummary from '@anime/components/anime-timeline-summary/anime-timeline-summary.astro'
import AnimePlayerOrder from '@anime/components/anime-player-order/anime-player-order.astro'
import AnimeWatchOrder from '@anime/components/anime-watch-order/anime-watch-order.astro'
import { buildAnimeTabHref } from '@anime/utils/anime-detail-tab'
import {
  animeFullFixture,
  animeTimelineFixture,
  animeWatchOrderFixture,
} from '@anime/fixtures'
import type { ShowcaseEntry } from '@components/showcase'
import { loadFromDetailPage } from './loaders-details'
import {
  malId,
  slug,
  summaryControls,
  summaryOf,
} from './entries-detail-summary'

export const detailTimelineEntries: readonly ShowcaseEntry[] = [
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
      'Franchise seasons/parts/movies in airing order, labeled by premiere; the watch page draws them as an OrderPath.',
    component: AnimeWatchOrder,
    fixture: { entries: animeWatchOrderFixture },
    controls: [{ name: 'entries', label: 'Entries (JSON)', kind: 'json' }],
    presets: [],
  },
  {
    slug: 'anime-player-order',
    title: 'AnimePlayerOrder',
    owner: 'anime',
    summary:
      'Watch order under the episode player: numbered posters, Now watching and Full watch order.',
    component: AnimePlayerOrder,
    fixture: { entries: animeWatchOrderFixture, malId, slug },
    controls: [{ name: 'entries', label: 'Entries (JSON)', kind: 'json' }],
    presets: [],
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
      { name: 'fullHref', label: 'Full watch order href', kind: 'text' },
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
