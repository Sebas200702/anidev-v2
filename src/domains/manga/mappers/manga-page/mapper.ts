/**
 * Maps the extended printed-media payload to the shapes the page sections use.
 *
 * @module domains/manga/mappers/manga-page/mapper
 * @remarks
 * The characters and staff sections are the anime detail page's own
 * components, so the cast and staff are reshaped into `AnimeCharacter` and
 * `AnimeStaff` instead of duplicating the cards.
 */
import type { AnimeCharacter, AnimeStaff } from '@anime/types'
import type { MangaFullDetails } from '@manga/types'
import { buildCharacterHref, buildPersonHref } from '@people/utils/people-href'
import { CAST_ROLE_ORDER } from './constants'

const roleRank = (role: string): number => {
  const order: readonly string[] = CAST_ROLE_ORDER
  const rank = order.indexOf(role)
  return rank === -1 ? CAST_ROLE_ORDER.length : rank
}

/**
 * The cast with main characters first, as the anime page lists it.
 *
 * @param characters - Cast of the work (repository order: role, then name)
 * @returns `AnimeCharacter`s, `Main` → `Supporting` → the rest, names kept in order
 */
export const mapMangaCharacters = (
  characters: MangaFullDetails['characters']
): AnimeCharacter[] =>
  characters
    .map((character, index) => ({ character, index }))
    .toSorted(
      (a, b) =>
        roleRank(a.character.role) - roleRank(b.character.role) ||
        a.index - b.index
    )
    .map(({ character }) => ({
      malId: character.characterId,
      url: buildCharacterHref({
        malId: character.characterId,
        name: character.name,
      }),
      name: character.name,
      role: character.role,
      imageUrl: character.imageUrl,
      about: null,
      voiceActors: character.voiceActors.map((actor) => ({
        language: actor.language,
        person: {
          malId: actor.staffId,
          url: buildPersonHref({ malId: actor.staffId, name: actor.name }),
          name: actor.name,
          imageUrl: actor.imageUrl,
        },
      })),
    }))

/**
 * Staff credits grouped by person: one row per person with every position.
 *
 * @param staff - One entry per person and role
 * @returns `AnimeStaff` in first-credit order, positions without repeats
 */
export const mapMangaStaff = (
  staff: MangaFullDetails['staff']
): AnimeStaff[] => {
  const people = new Map<number, AnimeStaff>()
  for (const { staffId, name, role, imageUrl } of staff) {
    const entry = people.get(staffId) ?? {
      person: {
        malId: staffId,
        url: buildPersonHref({ malId: staffId, name }),
        name,
        imageUrl,
      },
      positions: [],
    }
    if (role && !entry.positions.includes(role)) entry.positions.push(role)
    people.set(staffId, entry)
  }
  return [...people.values()]
}
