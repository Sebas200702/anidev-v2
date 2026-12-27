/**
 * Database row shapes shared by the people repositories and mappers.
 *
 * @module domains/people/types/rows
 * @remarks Declared as `type` aliases so raw `db.execute<Row>()` accepts them.
 */
import type { PeopleMedium } from './index'

export type CharacterCardRow = {
  malId: number
  name: string
  nameKanji: string | null
  favorites: number | null
}

export type CharacterProfileRow = CharacterCardRow & {
  about: string | null
  gender: string | null
  dateOfBirth: Date | null
  bloodType: string | null
  height: number | null
  weight: number | null
  age: string | null
  birthday: string | null
}

export type VoiceActorRow = { language: string; staffId: number; name: string }

export type AppearanceRow = {
  medium: PeopleMedium
  malId: number
  title: string
  titleEnglish?: string | null
  titleJapanese?: string | null
  role: string
}

export type PersonCardRow = {
  malId: number
  name: string
  favorites: number | null
}

export type PersonProfileRow = PersonCardRow & {
  givenName: string | null
  familyName: string | null
  birthday: string | null
  gender: string | null
  about: string | null
  birthplace: string | null
  bloodType: string | null
  height: number | null
}

export type PersonCountsRow = {
  voices: number
  animeCredits: number
  mangaCredits: number
  music: number
}

export type PersonVoiceRow = {
  characterId: number
  characterName: string
  language: string
  anime:
    | {
        malId: number
        title: string
        titleEnglish?: string | null
        titleJapanese?: string | null
        role: string | null
      }[]
    | null
}

export type PersonCreditRow = {
  medium: PeopleMedium
  malId: number
  title: string
  titleEnglish?: string | null
  titleJapanese?: string | null
  year: number | null
  score: number | null
  positions: string[]
}

export type PersonDecadeRow = { decade: number; count: number }

export type PersonPositionRow = { name: string; count: number }

export type PersonLanguageRow = { language: string; count: number }
