/**
 * Type definitions for the anime character mapper.
 *
 * @module domains/anime/mappers/anime-character/types
 */
import type {
  AnimeCharacterDB,
  CharacterDB,
  CharacterVoiceActorDB,
  StaffDB,
} from '@anime/types'

/** Character columns the cast payload needs (no `about`). */
export type CastCharacterRow = Pick<CharacterDB, 'malId' | 'name' | 'nameKanji'>

/**
 * Input for assembling anime character payloads.
 */
export interface MapAnimeCharactersInput {
  refs: AnimeCharacterDB[]
  characters: CastCharacterRow[]
  voiceRelations: CharacterVoiceActorDB[]
  staff: StaffDB[]
}
