/**
 * Pure helpers behind the character card and row text and link.
 *
 * @module domains/search/components/search-character-card/helpers
 */
import { buildCharacterHref } from '@people/utils/people-href'
import type { CharacterSearchCard } from '@search/services/catalog-search'

/**
 * The main anime with `+N` for the other appearances
 * (`Jujutsu Kaisen +8`); `undefined` without one.
 */
export const getCharacterAppearance = (
  anime: CharacterSearchCard['anime'],
  animeCount: number
): string | undefined => {
  if (!anime) return undefined
  return animeCount > 1 ? `${anime.title} +${animeCount - 1}` : anime.title
}

/** Link of the card: the character's own page. */
export const getCharacterCardHref = ({
  malId,
  name,
}: Pick<CharacterSearchCard, 'malId' | 'name'>): string =>
  buildCharacterHref({ malId, name })
