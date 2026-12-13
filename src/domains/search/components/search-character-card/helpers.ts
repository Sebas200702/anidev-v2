/**
 * Pure helpers behind the SearchCharacterCard caption and link.
 *
 * @module domains/search/components/search-character-card/helpers
 */
import { buildCharacterHref } from '@people/utils/people-href'
import { formatPersonName } from '@utils/person-name'
import type {
  CharacterSearchCard,
  SearchVoiceActor,
} from '@search/services/catalog-search'

/**
 * `CV <name>` for the character's Japanese voice actor (any voice actor when
 * there is no Japanese one), names in reading order; `undefined` without
 * a cast.
 */
export const getCharacterVoiceLine = (
  voiceActors: readonly SearchVoiceActor[]
): string | undefined => {
  const actor =
    voiceActors.find(({ language }) => language === 'Japanese') ??
    voiceActors[0]
  return actor ? `CV ${formatPersonName(actor.name)}` : undefined
}

/** Link of the card: the character's own page. */
export const getCharacterCardHref = ({
  malId,
  name,
}: Pick<CharacterSearchCard, 'malId' | 'name'>): string =>
  buildCharacterHref({ malId, name })
