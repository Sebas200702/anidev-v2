/**
 * Profile fixtures of the character and person pages.
 *
 * @module domains/people/showcase/fixtures-profile
 * @remarks Also the sample payloads of the cache shape guard.
 */
import type { CharacterProfile, PersonProfile } from '@people/types'

export const characterProfileFixture: CharacterProfile = {
  malId: 45627,
  name: 'Levi',
  nameKanji: 'リヴァイ',
  imageUrl: '/media/character/45627/poster/large',
  favorites: 130000,
  about:
    'Affiliations: Scouting Legion\n\nCaptain of the Special Operations Squad.',
  gender: 'Male',
  dateOfBirth: null,
  birthday: '--12-25',
  bloodType: 'A',
  height: 160,
  weight: 65,
  age: '30-',
  hairColor: 'Black',
  eyeColor: 'Gray',
  facts: { species: ['Human'], like: ['Cleaning'], creator: ['Isayama'] },
  links: [{ label: 'AniDB', href: 'https://anidb.net/character/1' }],
  voiceActors: [
    {
      language: 'Japanese',
      actors: [
        {
          staffId: 118,
          name: 'Kamiya, Hiroshi',
          imageUrl: '/media/staff/118/poster/small',
        },
      ],
    },
  ],
}

export const personProfileFixture: PersonProfile = {
  malId: 81,
  name: 'Mizuki, Nana',
  imageUrl: '/media/staff/81/poster/large',
  favorites: 9000,
  givenName: '奈々',
  familyName: '水樹',
  birthday: '1980-01-21',
  gender: 'Female',
  about: 'Hobbies: making sweets\n\nJapanese voice actress and singer.',
  birthplace: 'Niihama, Ehime, Japan',
  bloodType: 'O',
  height: 153,
  nameNative: '水樹奈々',
  deathDate: null,
  activeFrom: 1997,
  activeTo: null,
  facts: {
    occupation: ['Voice actor', 'Singer'],
    award: ['Seiyu Awards: Best Personality'],
  },
  links: [{ label: 'Official website', href: 'https://example.com/' }],
  counts: { voices: 3, animeCredits: 1, mangaCredits: 0, music: 2 },
}
