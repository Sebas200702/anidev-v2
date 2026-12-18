/**
 * Showcase entries for the About page's decorative mock screens.
 *
 * @module shared/components/showcase/entries-about-mocks
 */
import {
  AboutListMock,
  AboutPartyMock,
  AboutPlayerMock,
} from '@components/about'
import { SHOWCASE_SAMPLE_IMAGE } from './constants'
import type { ShowcaseEntry } from './types'

const title = {
  title: 'Shingeki no Kyojin',
  imageUrl: SHOWCASE_SAMPLE_IMAGE,
  smallImageUrl: SHOWCASE_SAMPLE_IMAGE,
  meta: 'TV · 2013',
}

/** Player, AniParty and list stills drawn with a real title. */
export const aboutMockShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'about-player-mock',
    title: 'AboutPlayerMock',
    owner: 'shared',
    summary: 'Decorative still of the player over a title poster.',
    component: AboutPlayerMock,
    fixture: { anime: title },
    controls: [
      { name: 'anime.title', label: 'Title', kind: 'text' },
      { name: 'anime.imageUrl', label: 'Poster URL', kind: 'text' },
    ],
  },
  {
    slug: 'about-party-mock',
    title: 'AboutPartyMock',
    owner: 'shared',
    summary: 'Decorative still of an AniParty room.',
    component: AboutPartyMock,
    fixture: { anime: title },
    controls: [
      { name: 'anime.title', label: 'Title', kind: 'text' },
      { name: 'anime.meta', label: 'Meta line', kind: 'text' },
    ],
  },
  {
    slug: 'about-list-mock',
    title: 'AboutListMock',
    owner: 'shared',
    summary: 'Decorative still of a watch list with real titles.',
    component: AboutListMock,
    fixture: { items: [title, title, title, title] },
    controls: [{ name: 'items', label: 'Items', kind: 'json' }],
    presets: [{ label: 'empty (renders nothing)', values: { items: '[]' } }],
  },
]
