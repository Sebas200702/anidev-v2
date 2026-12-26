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
 * The character's Japanese voice actor (any voice actor when there is no
 * Japanese one), name in reading order; `undefined` without a cast.
 */
export const getCharacterVoice = (
  voiceActors: readonly SearchVoiceActor[]
): SearchVoiceActor | undefined => {
  const actor =
    voiceActors.find(({ language }) => language === 'Japanese') ??
    voiceActors[0]
  return actor && { ...actor, name: formatPersonName(actor.name) }
}

/** Link of the card: the character's own page. */
export const getCharacterCardHref = ({
  malId,
  name,
}: Pick<CharacterSearchCard, 'malId' | 'name'>): string =>
  buildCharacterHref({ malId, name })
