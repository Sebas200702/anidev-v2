/**
 * Showcase entries of the character page, the person page and their links.
 *
 * @module domains/people/showcase/entries-profile
 * @remarks Fixture-only: the page route loads every section.
 */
import type { ShowcaseEntry } from '@components/showcase'
import { awardCardsEntry } from './entries-awards'
import { CharacterDetails } from '@people/components/character-details'
import { EntityLinks } from '@people/components/entity-links'
import { FactText } from '@people/components/fact-text'
import { PeopleMediaSection } from '@people/components/media-section'
import { PersonDetails } from '@people/components/person-details'
import { TmdbCredit } from '@people/components/tmdb-credit'
import { mediaItemsFixture } from './fixtures-media'
import {
  characterProfileFixture,
  personProfileFixture,
} from './fixtures-profile'

const emptyList = { list: [], total: 0 }

export const peopleProfileShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'character-details',
    title: 'CharacterDetails',
    owner: 'people',
    summary: 'Character page: hero, information facts and dub languages.',
    component: CharacterDetails,
    fixture: {
      tab: 'overview',
      profile: characterProfileFixture,
      sections: {
        appearances: [],
        total: 0,
        role: 'main',
        counts: null,
        media: mediaItemsFixture(5),
        page: 1,
      },
    },
    controls: [
      { name: 'profile.birthday', label: 'Birthday', kind: 'text' },
      { name: 'profile.age', label: 'Age', kind: 'text' },
      { name: 'profile.bloodType', label: 'Blood type', kind: 'text' },
      { name: 'profile.height', label: 'Height', kind: 'number' },
      {
        name: 'tab',
        label: 'Tab',
        kind: 'select',
        options: ['overview', 'media'],
      },
    ],
    presets: [
      { label: 'year only', values: { 'profile.birthday': '1998' } },
      { label: 'unknown age', values: { 'profile.age': 'Unknown' } },
      { label: 'media tab', values: { tab: 'media' } },
    ],
  },
  {
    slug: 'person-details',
    title: 'PersonDetails',
    owner: 'people',
    summary: 'Staff page: information facts and external links.',
    component: PersonDetails,
    fixture: {
      tab: 'overview',
      profile: personProfileFixture,
      sections: {
        stats: null,
        voices: emptyList,
        animeCredits: emptyList,
        mangaCredits: emptyList,
        media: mediaItemsFixture(5),
        page: 1,
      },
    },
    controls: [
      { name: 'profile.birthplace', label: 'Birthplace', kind: 'text' },
      { name: 'profile.height', label: 'Height', kind: 'number' },
      { name: 'profile.links', label: 'Links', kind: 'json' },
      {
        name: 'tab',
        label: 'Tab',
        kind: 'select',
        options: ['overview', 'media'],
      },
    ],
  },
  {
    slug: 'people-media-section',
    title: 'PeopleMediaSection',
    owner: 'people',
    summary: 'Gallery of a character or person: media tab or Overview preview.',
    component: PeopleMediaSection,
    fixture: {
      tab: 'media',
      media: mediaItemsFixture(23),
      name: 'Mizuki, Nana',
      href: '#',
    },
    controls: [
      {
        name: 'tab',
        label: 'Tab',
        kind: 'select',
        options: ['media', 'overview'],
      },
      { name: 'media', label: 'Images (JSON)', kind: 'json' },
    ],
    presets: [1, 2, 3, 20].map((count) => ({
      label: `${count} portrait${count === 1 ? '' : 's'}`,
      values: { media: JSON.stringify(mediaItemsFixture(count)) },
    })),
  },
  {
    slug: 'entity-links',
    title: 'EntityLinks',
    owner: 'people',
    summary: 'External links of an artist, person or studio.',
    component: EntityLinks,
    fixture: { links: personProfileFixture.links },
    controls: [{ name: 'links', label: 'Links', kind: 'json' }],
    stageClass: 'max-w-sm',
  },
  {
    slug: 'fact-text',
    title: 'FactText',
    owner: 'people',
    summary: 'A long list of facts, clamped behind Read more.',
    component: FactText,
    fixture: {
      id: 'notable-works',
      title: 'Notable works',
      kanji: '代表作',
      values: ['Spirited Away', 'My Neighbor Totoro'],
    },
    controls: [{ name: 'values', label: 'Values', kind: 'json' }],
  },
  awardCardsEntry,
  {
    slug: 'tmdb-credit',
    title: 'TmdbCredit',
    owner: 'people',
    summary: 'Attribution beside facts that come from TMDB.',
    component: TmdbCredit,
    fixture: {},
    controls: [],
  },
]
