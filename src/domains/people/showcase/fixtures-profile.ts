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
  pictureCredit: { source: 'x', href: 'https://x.com/NM_NANAPARTY' },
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
  awards: [
    {
      name: 'Seiyu Awards: Best Personality',
      wins: [{ year: 2009, work: 'Nana', href: '/anime/877/nana' }],
    },
  ],
  notableWorks: {
    cards: [
      {
        medium: 'anime',
        malId: 877,
        title: 'Nana',
        titleEnglish: 'Nana',
        titleJapanese: 'NANA',
        year: 2006,
        score: 8.6,
        type: 'TV',
        positions: ['Voice actor'],
        imageUrl: '/media/anime/877/poster/large',
      },
    ],
    others: ['Kouhaku Uta Gassen'],
  },
  links: [{ label: 'Official website', href: 'https://example.com/' }],
  counts: { voices: 3, animeCredits: 1, mangaCredits: 0, music: 2 },
}
