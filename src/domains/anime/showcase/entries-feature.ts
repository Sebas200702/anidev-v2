/**
 * Showcase entries of the home feature blocks.
 *
 * @module domains/anime/showcase/entries-feature
 */
import { AnimeFeatureBanner } from '@anime/components/anime-feature-banner'
import { AnimeSpotlight } from '@anime/components/anime-spotlight'
import { animeFeatureFixture } from '@anime/fixtures'
import type { ShowcaseControl, ShowcaseEntry } from '@components/showcase'
import { loadFeature } from './loaders-feature'

const featureControls: readonly ShowcaseControl[] = [
  { name: 'feature.title', label: 'Title', kind: 'text' },
  { name: 'feature.altTitle', label: 'English title', kind: 'text' },
  { name: 'feature.description', label: 'Synopsis', kind: 'text' },
  { name: 'feature.score', label: 'Score', kind: 'number' },
  { name: 'feature.season', label: 'Season', kind: 'text' },
  { name: 'feature.year', label: 'Year', kind: 'number' },
  { name: 'feature.episodes', label: 'Episodes', kind: 'number' },
]

/** The clear-art spotlight and the ticket banner of the home page. */
export const animeFeatureEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'anime-spotlight',
    title: 'AnimeSpotlight',
    owner: 'anime',
    summary:
      'Home block: large clear art over a halo and the outlined title, facts and actions beside it. Draws a new anime per load.',
    component: AnimeSpotlight,
    fixture: { feature: animeFeatureFixture, headingId: 'showcase-spotlight' },
    load: loadFeature('spotlight'),
    controls: [
      ...featureControls,
      { name: 'feature.clearArt', label: 'Clear art URL', kind: 'text' },
    ],
    presets: [
      { label: 'no English title', values: { 'feature.altTitle': '' } },
      { label: 'unscored', values: { 'feature.score': '0' } },
    ],
  },
  {
    slug: 'anime-feature-banner',
    title: 'AnimeFeatureBanner',
    owner: 'anime',
    summary:
      'Home ticket strip: banner with gradient and clear logo, perforated edge, genres, facts, synopsis and actions.',
    component: AnimeFeatureBanner,
    fixture: { feature: animeFeatureFixture, headingId: 'showcase-banner' },
    load: loadFeature('banner'),
    controls: [
      ...featureControls,
      { name: 'feature.bannerImage', label: 'Banner URL', kind: 'text' },
      { name: 'feature.clearLogo', label: 'Clear logo URL', kind: 'text' },
    ],
    presets: [{ label: 'unscored', values: { 'feature.score': '0' } }],
  },
]
