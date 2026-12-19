/**
 * Showcase entries for the About page components.
 *
 * @module shared/components/showcase/entries-about
 */
import {
  AboutCreators,
  AboutHero,
  AboutOpenSource,
  AboutPrinciples,
  AboutSources,
  ABOUT_CREATORS,
  ABOUT_PRINCIPLES,
  ABOUT_SOURCES,
  buildAboutStats,
} from '@components/about'
import AboutFeatureDemo from '@components/about/showcase-demo.astro'
import { SHOWCASE_SAMPLE_IMAGE } from './constants'
import { aboutMockShowcaseEntries } from './entries-about-mocks'
import type { ShowcaseEntry } from './types'

const poster = {
  imageUrl: SHOWCASE_SAMPLE_IMAGE,
  smallImageUrl: SHOWCASE_SAMPLE_IMAGE,
}
const json = (name: string, label: string) =>
  ({ name, label, kind: 'json' }) as const

/** The About page's landing blocks. */
export const aboutShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'about-hero',
    title: 'AboutHero',
    owner: 'shared',
    summary:
      'Opening of /about: statement, live catalog numbers and a poster wall.',
    component: AboutHero,
    fixture: {
      stats: buildAboutStats({
        anime: 30800,
        manga: 70800,
        music: 29000,
        character: 311000,
      }),
      posters: Array.from({ length: 8 }, () => poster),
    },
    controls: [json('stats', 'Stats'), json('posters', 'Posters')],
    presets: [{ label: 'no posters', values: { posters: '[]' } }],
  },
  {
    slug: 'about-feature',
    title: 'AboutFeature',
    owner: 'shared',
    summary:
      'Feature block: copy beside a visual slot, alternating sides. Filled here with placeholder tiles.',
    component: AboutFeatureDemo,
    fixture: {
      headingId: 'showcase-about-feature',
      kicker: 'Catalog and search',
      kanji: '探索',
      title: 'Find your next favorite',
      text: 'Browse by genre, season, studio or score.',
      points: ['Filters and a relevance-ranked search'],
      href: '/search/anime',
      cta: 'Browse anime',
      reverse: false,
    },
    controls: [
      { name: 'kicker', label: 'Kicker', kind: 'text' },
      { name: 'title', label: 'Title', kind: 'text' },
      { name: 'kanji', label: 'Japanese backdrop', kind: 'text' },
      { name: 'text', label: 'Text', kind: 'text' },
      json('points', 'Points'),
      { name: 'cta', label: 'Link label', kind: 'text' },
      { name: 'reverse', label: 'Visual on the left', kind: 'boolean' },
    ],
  },
  {
    slug: 'about-principles',
    title: 'AboutPrinciples',
    owner: 'shared',
    summary: 'The four promises as a bordered grid.',
    component: AboutPrinciples,
    fixture: { principles: ABOUT_PRINCIPLES },
    controls: [],
  },
  {
    slug: 'about-sources',
    title: 'AboutSources',
    owner: 'shared',
    summary: 'Data providers behind the catalog.',
    component: AboutSources,
    fixture: { sources: ABOUT_SOURCES },
    controls: [json('sources', 'Sources')],
  },
  {
    slug: 'about-creators',
    title: 'AboutCreators',
    owner: 'shared',
    summary: 'Creator cards with initials avatar and GitHub link.',
    component: AboutCreators,
    fixture: { creators: ABOUT_CREATORS },
    controls: [json('creators', 'Creators')],
  },
  {
    slug: 'about-open-source',
    title: 'AboutOpenSource',
    owner: 'shared',
    summary: 'Closing call to action: repository, issues and browse links.',
    component: AboutOpenSource,
    fixture: {},
    controls: [],
  },
  ...aboutMockShowcaseEntries,
]
