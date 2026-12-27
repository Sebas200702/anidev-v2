/**
 * Maps person rows to API DTOs.
 *
 * @module domains/people/mappers/person/mapper
 */
import { normalizeCastRole } from '@people/mappers/cast-role'
import {
  characterImageUrl,
  personImageUrl,
  workImageUrl,
} from '@people/mappers/media'
import { type FactRow, groupFacts } from '@people/utils/entity-facts'
import {
  type ExternalIdRow,
  mergeLinks,
  toIdLinks,
} from '@people/utils/external-id-links'
import { type StoredLink, toExternalLinks } from '@people/utils/external-links'
import type {
  PersonCard,
  PersonCardRow,
  PersonCountsRow,
  PersonCredit,
  PersonCreditRow,
  PersonProfile,
  PersonProfileRow,
  PersonVoice,
  PersonVoiceRow,
} from '@people/types'

/** Maps a search row to a {@link PersonCard}. */
export const mapPersonCard = ({
  malId,
  name,
  favorites,
}: PersonCardRow): PersonCard => ({
  malId,
  name,
  favorites,
  imageUrl: personImageUrl(malId),
})

/** Rows of the fact and external id tables. */
export interface PersonExtras {
  facts?: FactRow[]
  externalIds?: ExternalIdRow[]
}

/** Maps the profile row and its credit counts to a {@link PersonProfile}. */
export const mapPersonProfile = (
  row: PersonProfileRow,
  counts: PersonCountsRow,
  links: StoredLink[],
  { facts = [], externalIds = [] }: PersonExtras = {}
): PersonProfile => ({
  ...mapPersonCard(row),
  givenName: row.givenName,
  familyName: row.familyName,
  birthday: row.birthday,
  gender: row.gender,
  about: row.about,
  birthplace: row.birthplace,
  bloodType: row.bloodType,
  height: row.height,
  nameNative: row.nameNative,
  deathDate: row.deathDate,
  activeFrom: row.activeFrom,
  activeTo: row.activeTo,
  facts: groupFacts(facts),
  notableWorks: { cards: [], others: [] },
  awards: [],
  links: toExternalLinks(mergeLinks(links, toIdLinks(externalIds, 'staff'))),
  counts,
})

/** Maps a voiced character with its anime. */
export const mapPersonVoice = ({
  characterId,
  characterName,
  language,
  anime,
}: PersonVoiceRow): PersonVoice => ({
  character: {
    malId: characterId,
    name: characterName,
    imageUrl: characterImageUrl(characterId),
  },
  language,
  anime: (anime ?? []).map(
    ({ malId, title, titleEnglish, titleJapanese, role }) => ({
      malId,
      title,
      titleEnglish: titleEnglish ?? null,
      titleJapanese: titleJapanese ?? null,
      role: normalizeCastRole(role),
      imageUrl: workImageUrl('anime', malId),
    })
  ),
})

/** Maps a staff credit (one work, every position). */
export const mapPersonCredit = ({
  medium,
  malId,
  title,
  titleEnglish,
  titleJapanese,
  year,
  score,
  positions,
}: PersonCreditRow): PersonCredit => ({
  medium,
  malId,
  title,
  titleEnglish: titleEnglish ?? null,
  titleJapanese: titleJapanese ?? null,
  year,
  score,
  positions,
  imageUrl: workImageUrl(medium, malId),
})
