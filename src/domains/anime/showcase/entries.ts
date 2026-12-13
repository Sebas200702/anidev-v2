/**
 * Showcase entries for the anime domain's components.
 *
 * @module domains/anime/showcase/entries
 * @remarks
 * Each entry names a loader; the **route** runs it inside a `try/catch` and falls
 * back to the fixture, so no component fetches and an outage degrades one
 * playground instead of the page.
 *
 * Control names are dot paths because these components take a single object prop.
 *
 * @see {@link module:pages/showcase}
 */
import AnimeCard from '@anime/components/anime-card/anime-card.astro'
import AnimeCarousel from '@anime/components/anime-carousel/anime-carousel.astro'
import WatchEpisodeHeader from '@anime/components/watch-episode-header/watch-episode-header.astro'
import CarouselItem from '@anime/components/anime-carousel/carousel-item/carousel-item.astro'
import { animeCardFixture, carouselItemFixture } from '@anime/fixtures'
import { animeScoreControl, animeStatusControl } from './controls'
import type { ShowcaseEntry } from '@components/showcase'
import { animeDetailEntries } from './entries-details'
import { animeFeatureEntries } from './entries-feature'
import { loadCard, loadCarousel } from './loaders'
import { genresSchema } from './schemas'

/** Every anime component, in index order. */
export const animeShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'anime-card',
    title: 'AnimeCard',
    owner: 'anime',
    summary: 'Editorial poster card; the status dot pulses only while airing.',
    component: AnimeCard,
    fixture: { anime: animeCardFixture },
    load: loadCard,
    controls: [
      { name: 'anime.title', label: 'Title', kind: 'text' },
      animeStatusControl('anime.status'),
      animeScoreControl('anime.score'),
      { name: 'anime.year', label: 'Year', kind: 'number' },
      { name: 'anime.type', label: 'Type', kind: 'text' },
      { name: 'anime.season', label: 'Season', kind: 'text' },
      { name: 'anime.episodes', label: 'Episodes', kind: 'number' },
      { name: 'anime.rank', label: 'Rank', kind: 'number' },
      { name: 'anime.imageUrl', label: 'Poster URL', kind: 'text' },
    ],
    presets: [
      { label: 'airing', values: { 'anime.status': 'Currently Airing' } },
      { label: 'finished', values: { 'anime.status': 'Finished Airing' } },
      { label: 'not yet aired', values: { 'anime.status': 'Not yet aired' } },
      { label: 'unrated', values: { 'anime.score': '0', 'anime.year': '0' } },
      {
        label: 'long title',
        values: {
          'anime.title':
            'Kono Subarashii Sekai ni Shukufuku wo! Kurenai Densetsu',
        },
      },
    ],
    stageClass: 'max-w-60',
  },
  {
    slug: 'carousel-item',
    title: 'CarouselItem',
    owner: 'anime',
    summary: 'One featured slide: banner, scrims, clear logo and actions.',
    component: CarouselItem,
    fixture: {
      item: carouselItemFixture,
      theme: { genre: 'Action', years: { from: 2013, to: 2019 } },
    },
    load: loadCarousel,
    controls: [
      {
        name: 'theme',
        label: 'Theme (JSON)',
        kind: 'json',
        placeholder: '{"genre":"Romance","years":{"from":2020}}',
      },
      { name: 'item.title', label: 'Title', kind: 'text' },
      { name: 'item.description', label: 'Synopsis', kind: 'text' },
      animeScoreControl('item.score'),
      { name: 'item.year', label: 'Year', kind: 'number' },
      { name: 'item.season', label: 'Season', kind: 'text' },
      {
        name: 'item.genres',
        label: 'Genres (JSON)',
        kind: 'json',
        schema: genresSchema,
        placeholder:
          '[{"malId":1,"name":"Action","url":"/search/anime/genre-action"}]',
      },
      { name: 'item.bannerImage', label: 'Banner URL', kind: 'text' },
      { name: 'item.clearLogo', label: 'Clear logo URL', kind: 'text' },
      { name: 'priority', label: 'LCP slide (high priority)', kind: 'boolean' },
    ],
    presets: [
      { label: 'no theme', values: { theme: '{}' } },
      { label: 'no synopsis', values: { 'item.description': '' } },
      { label: 'no genres', values: { 'item.genres': '[]' } },
      { label: 'no artwork', values: { 'item.clearLogo': '' } },
    ],
    stageClass: 'relative h-[60vh]',
  },
  {
    slug: 'anime-carousel',
    title: 'AnimeCarousel',
    owner: 'anime',
    summary:
      'The hero: every slide server-rendered, autoplay opt-out on motion.',
    component: AnimeCarousel,
    fixture: { items: [carouselItemFixture], theme: { genre: 'Action' } },
    load: loadCarousel,
    controls: [
      { name: 'items.0.title', label: 'First slide title', kind: 'text' },
      { name: 'items', label: 'Slides (JSON)', kind: 'json' },
      {
        name: 'theme',
        label: 'Theme (JSON)',
        kind: 'json',
        placeholder: '{"genre":"Romance","years":{"from":2020}}',
      },
    ],
    presets: [
      { label: 'single slide', values: {} },
      { label: 'no theme', values: { theme: '{}' } },
    ],
  },
  {
    slug: 'watch-episode-header',
    title: 'WatchEpisodeHeader',
    owner: 'anime',
    summary:
      'Kicker, title, runtime and previous/next links under the episode player.',
    component: WatchEpisodeHeader,
    fixture: {
      animeTitle: 'Sousou no Frieren',
      episodeNumber: 3,
      title: 'Un viaje de verdad',
      duration: '24 min',
      aired: '2023-10-06',
      previousEpisodeHref: '/anime/52991/episode/2',
      nextEpisodeHref: '/anime/52991/episode/4',
    },
    controls: [
      { name: 'animeTitle', label: 'Anime', kind: 'text' },
      { name: 'episodeNumber', label: 'Episode', kind: 'number' },
      { name: 'title', label: 'Title', kind: 'text' },
      { name: 'duration', label: 'Duration', kind: 'text' },
      { name: 'aired', label: 'Aired', kind: 'text' },
    ],
    stageClass: 'max-w-3xl',
  },
  ...animeFeatureEntries,
  ...animeDetailEntries,
]
