/**
 * Maps database character and staff rows into anime character payloads.
 *
 * @module domains/anime/mappers/anime-character/mapper
 */
import type { AnimeCharacter, CharacterVoiceActorDB } from '@anime/types'
import { config } from '@/config'
import { buildMediaUrl } from '@media/mappers/media-url'
import { buildCharacterHref, buildPersonHref } from '@people/utils/people-href'
import { logger } from '@utils/logger-util'
import type { MapAnimeCharactersInput } from './types'

const ROLE_RANK: Record<string, number> = { Main: 0, Supporting: 1 }

/** Sort rank of a cast role: Main, Supporting, then anything else. */
const roleRank = (role: string | null): number =>
  role ? (ROLE_RANK[role] ?? 2) : 2

/**
 * Maps join-table references and related rows into {@link AnimeCharacter} payloads.
 *
 * @param input - Character references, rows, and voice actor relations
 * @returns Cast list, one entry per character, ordered by role rank then id
 *
 * @remarks
 * **Lookups:** `Map` by `malId` for characters and staff; voice relations grouped
 * per `characterId`.
 *
 * **Duplicates:** `anime_character` is keyed by role too, so a character can
 * appear once per role; entries collapse to the best role (Main > Supporting >
 * Background). The list is ordered by role rank, then character id.
 *
 * **Missing rows:** a ref with no `character` row is logged and skipped, never
 * failing the whole list.
 *
 * **Payload:** `about` is not emitted (the cast UI never reads it; the
 * character page has its own endpoint).
 *
 * **Voice actors:** (voice actors are stored per character, not per anime, so a
 * character shows every dub credit of the character, not only this anime's)
 * Skips voice rows whose `staffId` is missing from `staffMap`
 * (partial sync) rather than failing.
 *
 * **URLs:** Character page `/character/{id}/{slug}` and voice actor page `/staff/{id}/{slug}` (absolute); poster URLs via CDN helper.
 *
 * @see {@link animeCharacterService}
 */
export const mapAnimeCharacters = ({
  refs,
  characters,
  voiceRelations,
  staff,
}: MapAnimeCharactersInput): AnimeCharacter[] => {
  const characterMap = new Map(characters.map((c) => [c.malId, c]))

  const staffMap = new Map(staff.map((s) => [s.malId, s]))

  const voiceMap = new Map<number, CharacterVoiceActorDB[]>()
  for (const vr of voiceRelations) {
    const list = voiceMap.get(vr.characterId) ?? []
    list.push(vr)
    voiceMap.set(vr.characterId, list)
  }

  const best = new Map<number, (typeof refs)[number]>()
  for (const ref of refs) {
    const current = best.get(ref.characterId)
    if (!current || roleRank(ref.role) < roleRank(current.role)) {
      best.set(ref.characterId, ref)
    }
  }
  const ordered = [...best.values()].sort(
    (a, b) =>
      roleRank(a.role) - roleRank(b.role) || a.characterId - b.characterId
  )

  return ordered.flatMap((ref) => {
    const character = characterMap.get(ref.characterId)
    if (!character) {
      logger.warn(
        { characterId: ref.characterId, animeId: ref.animeId },
        '[ANIME_CHARACTERS] character row missing, skipping'
      )
      return []
    }

    const voices: AnimeCharacter['voiceActors'] = []
    for (const vr of voiceMap.get(ref.characterId) ?? []) {
      const person = staffMap.get(vr.staffId)
      if (!person) continue

      voices.push({
        person: {
          malId: person.malId,
          url: `${config.baseUrl}${buildPersonHref(person)}`,
          name: person.name,
          imageUrl: buildMediaUrl({
            entity: 'staff',
            entity_id: person.malId,
            type: 'poster',
            size: 'small',
            source: 'myanimelist',
          }),
        },
        language: vr.language,
      })
    }

    return [
      {
        malId: character.malId,
        url: `${config.baseUrl}${buildCharacterHref(character)}`,
        name: character.name,
        role: ref.role,
        imageUrl: buildMediaUrl({
          entity: 'character',
          entity_id: character.malId,
          type: 'poster',
          size: 'small',
          source: 'myanimelist',
        }),
        nameKanji: character.nameKanji ?? null,
        voiceActors: voices,
      },
    ]
  })
}
