/**
 * Showcase entries of the character page, the person page and their links.
 *
 * @module domains/people/showcase/entries-profile
 * @remarks Fixture-only: the page route loads every section.
 */
import type { ShowcaseEntry } from '@components/showcase'
import { CharacterDetails } from '@people/components/character-details'
import { EntityLinks } from '@people/components/entity-links'
import { PersonDetails } from '@people/components/person-details'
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
        page: 1,
      },
    },
    controls: [
      { name: 'profile.birthday', label: 'Birthday', kind: 'text' },
      { name: 'profile.age', label: 'Age', kind: 'text' },
      { name: 'profile.bloodType', label: 'Blood type', kind: 'text' },
      { name: 'profile.height', label: 'Height', kind: 'number' },
    ],
    presets: [
      { label: 'year only', values: { 'profile.birthday': '1998' } },
      { label: 'unknown age', values: { 'profile.age': 'Unknown' } },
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
        page: 1,
      },
    },
    controls: [
      { name: 'profile.birthplace', label: 'Birthplace', kind: 'text' },
      { name: 'profile.height', label: 'Height', kind: 'number' },
      { name: 'profile.links', label: 'Links', kind: 'json' },
    ],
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
]
