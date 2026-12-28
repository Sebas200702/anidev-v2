/**
 * Showcase entries for the studio and magazine page components.
 *
 * @module domains/producer/showcase/entries
 * @remarks Fixture-only: the page route passes each section its data.
 *
 * @see {@link module:pages/showcase}
 */
import { animeCardFixture } from '@anime/fixtures'
import type { ShowcaseEntry } from '@components/showcase'
import { LogoArt } from '@producer/components/logo-art'
import { ProducerAbout } from '@producer/components/producer-about'
import { ProducerWorks } from '@producer/components/producer-works'
import AnimeMediaGallery from '@anime/components/anime-media-gallery/anime-media-gallery.astro'
import { StatusStack } from '@producer/components/status-stack'
import { StudioPage } from '@producer/components/studio-page'
import { magazinePageFixture } from './fixtures-magazine'
import { studioPageFixture } from './fixtures-studio'

const SEGMENTS = [
  { key: 'finished', label: 'Finished', count: 42 },
  { key: 'publishing', label: 'Publishing', count: 7 },
  { key: 'on-hiatus', label: 'On hiatus', count: 3 },
  { key: 'discontinued', label: 'Discontinued', count: 1 },
]

/** Publication status bar, About section and the paged works list. */
export const producerShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'logo-art',
    title: 'LogoArt',
    owner: 'producer',
    summary: 'A company logo filling its box, or the initials without one.',
    component: LogoArt,
    fixture: {
      name: 'Toei Animation',
      imageUrl: '/placeholder.webp',
      sizes: '160px',
    },
    controls: [
      { name: 'name', label: 'Name', kind: 'text' },
      { name: 'imageUrl', label: 'Logo URL', kind: 'text' },
    ],
    presets: [{ label: 'no logo', values: { imageUrl: '' } }],
    stageClass: 'bg-surface-raised relative mx-auto size-40',
  },
  {
    slug: 'status-stack',
    title: 'StatusStack',
    owner: 'producer',
    summary: 'Stacked bar of a magazine’s series by publication status.',
    component: StatusStack,
    fixture: { segments: SEGMENTS },
    controls: [
      {
        name: 'segments',
        label: 'Segments (JSON)',
        kind: 'json',
        placeholder: JSON.stringify(SEGMENTS),
      },
    ],
    presets: [
      {
        label: 'all publishing',
        values: {
          segments: JSON.stringify([
            { key: 'publishing', label: 'Publishing', count: 12 },
          ]),
        },
      },
    ],
    stageClass: 'max-w-xl',
  },
  {
    slug: 'producer-about',
    title: 'ProducerAbout',
    owner: 'producer',
    summary: 'About section of a studio; a trailing credit line is split off.',
    component: ProducerAbout,
    fixture: {
      about:
        'Sunrise is a Japanese animation studio founded in 1972. It produced Cowboy Bebop and Gundam.\n\n(Source: Wikipedia)',
    },
    controls: [{ name: 'about', label: 'About', kind: 'text' }],
    stageClass: 'max-w-3xl',
  },
  {
    slug: 'producer-works',
    title: 'ProducerWorks',
    owner: 'producer',
    summary: 'Paged works of a studio or magazine, as cards or book rows.',
    component: ProducerWorks,
    fixture: {
      title: 'Anime',
      kind: 'anime',
      anime: [animeCardFixture],
      page: 1,
      pageCount: 3,
      total: 52,
      path: '/studio/14/sunrise/anime',
    },
    controls: [
      { name: 'title', label: 'Title', kind: 'text' },
      { name: 'page', label: 'Page', kind: 'number' },
      { name: 'pageCount', label: 'Page count', kind: 'number' },
      { name: 'total', label: 'Total', kind: 'number' },
    ],
    presets: [
      { label: 'last page', values: { page: '3' } },
      { label: 'single page', values: { pageCount: '1', total: '1' } },
    ],
  },
  {
    slug: 'studio-page',
    title: 'StudioPage',
    owner: 'producer',
    summary: 'Studio page: information rows and external links.',
    component: StudioPage,
    fixture: {
      page: studioPageFixture,
      tab: 'overview',
      tabs: [{ id: 'overview', label: 'Overview', href: '/showcase' }],
    },
    controls: [
      { name: 'page.country', label: 'Country', kind: 'text' },
      { name: 'page.links', label: 'Links', kind: 'json' },
    ],
  },
  {
    slug: 'magazine-media',
    title: 'MagazineMedia',
    owner: 'producer',
    summary: 'Magazine logos on the plate, with the credit a licence asks for.',
    component: AnimeMediaGallery,
    fixture: {
      media: magazinePageFixture.media,
      title: magazinePageFixture.name,
      backdropUrl: '',
      isLogoArt: true,
      hasKindLabels: false,
    },
    controls: [{ name: 'media', label: 'Media (JSON)', kind: 'json' }],
  },
]
