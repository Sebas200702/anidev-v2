/**
 * Fixtures of the people credit, role and cast showcase entries.
 *
 * @module domains/people/showcase/fixtures-credits
 */
import type {
  CharacterAppearance,
  CharacterProfile,
  PersonCredit,
  PersonVoice,
} from '@people/types'

const IMAGE = '/placeholder.webp'

/** A work credited with several positions. */
export const CREDIT_FIXTURE: PersonCredit = {
  malId: 1,
  title: 'Cowboy Bebop',
  titleEnglish: 'Cowboy Bebop',
  titleJapanese: 'カウボーイビバップ',
  imageUrl: IMAGE,
  medium: 'anime',
  year: 1998,
  score: 8.75,
  positions: ['Theme Song Performance', 'Insert Song Performance', 'Director'],
}

/** A character the person voices, with the anime it appears in. */
export const VOICE_FIXTURE: PersonVoice = {
  character: { malId: 1, name: 'Spiegel, Spike', imageUrl: IMAGE },
  language: 'Japanese',
  anime: [
    {
      malId: 1,
      title: 'Cowboy Bebop',
      titleEnglish: 'Cowboy Bebop',
      imageUrl: IMAGE,
      role: 'Main',
    },
  ],
}

/** A work where a character appears. */
export const APPEARANCE_FIXTURE: CharacterAppearance = {
  medium: 'anime',
  malId: 1,
  title: 'Cowboy Bebop',
  titleEnglish: 'Cowboy Bebop',
  titleJapanese: 'カウボーイビバップ',
  role: 'Main',
  imageUrl: IMAGE,
}

/** Voice actors of a character grouped by language. */
export const VOICE_ACTORS_FIXTURE: CharacterProfile['voiceActors'] = [
  {
    language: 'Japanese',
    actors: [
      { staffId: 1, name: 'Yamadera, Koichi', imageUrl: IMAGE },
      { staffId: 2, name: 'Ishizuka, Unsho', imageUrl: IMAGE },
    ],
  },
  {
    language: 'English',
    actors: [{ staffId: 3, name: 'Bowen, Steven', imageUrl: IMAGE }],
  },
  {
    language: 'Spanish',
    actors: [{ staffId: 4, name: 'Garcia, Luis', imageUrl: IMAGE }],
  },
]

/** A long biography, enough to trigger the clamp. */
export const LONG_ABOUT =
  'A former hitman of the Red Dragon Syndicate turned bounty hunter. '.repeat(8)
