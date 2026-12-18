/**
 * Bootstrap fixtures for the cast and staff sections of the detail page.
 *
 * @module domains/anime/fixtures/anime-people
 * @remarks
 * Typed as {@link AnimeCharacter} / {@link AnimeStaff}, so a schema change
 * fails the build. Used by the showcase only — never by a component.
 */
import type { AnimeCharacter, AnimeStaff } from '@anime/types'
import { buildCharacterHref, buildPersonHref } from '@people/utils/people-href'

const person = (malId: number, name: string) => ({
  malId,
  name,
  url: buildPersonHref({ malId, name }),
  imageUrl: '/placeholder.webp',
})

const character = (
  malId: number,
  name: string,
  role: string,
  actor: [number, string]
): AnimeCharacter => ({
  malId,
  name,
  role,
  url: buildCharacterHref({ malId, name }),
  imageUrl: '/placeholder.webp',
  about: null,
  voiceActors: [
    { person: person(actor[0], actor[1]), language: 'Japanese' },
    {
      person: person(actor[0] + 1000, 'English Dub Actor'),
      language: 'English',
    },
  ],
})

/** Main and supporting cast, each with a Japanese and an English voice. */
export const animeCharactersFixture: AnimeCharacter[] = [
  character(1, 'Spike Spiegel', 'Main', [11, 'Koichi Yamadera']),
  character(3, 'Jet Black', 'Main', [357, 'Unshou Ishizuka']),
  character(2, 'Faye Valentine', 'Main', [686, 'Megumi Hayashibara']),
  character(16, 'Edward Wong', 'Main', [1101, 'Aoi Tada']),
  character(4, 'Ein', 'Supporting', [1121, 'Kouichi Yamadera']),
  character(2734, 'Vicious', 'Supporting', [167, 'Norio Wakamoto']),
]

/** Key staff with their credited positions. */
export const animeStaffFixture: AnimeStaff[] = [
  { person: person(2009, 'Shinichiro Watanabe'), positions: ['Director'] },
  { person: person(6001, 'Keiko Nobumoto'), positions: ['Series Composition'] },
  { person: person(1800, 'Yoko Kanno'), positions: ['Music'] },
  {
    person: person(2010, 'Toshihiro Kawamoto'),
    positions: ['Character Design', 'Animation Director'],
  },
  { person: person(5068, 'Masahiro Maeda'), positions: ['Episode Director'] },
]
