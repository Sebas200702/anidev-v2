/**
 * Text of the artist and staff cards and rows.
 *
 * @module domains/search/components/search-person-card/helpers
 */
import type { SearchResultRow } from '@search/mappers/search-result-row'

/** Fact of the row's meta line that counts songs, roles or credits. */
const COUNT_PATTERN = /^[\d,]+ (songs|roles|credits)$/i

/**
 * The kind (`Artist`, `Voice actor`, `Staff`) and the one count of a person
 * row; other facts of the row (anime count, birthday) are left out.
 */
export const getPersonFacts = ({
  type,
  tag,
  meta,
}: Pick<SearchResultRow, 'type' | 'tag' | 'meta'>) => {
  const staffKind = tag === 'VOICE ACTOR' ? 'Voice actor' : 'Staff'
  return {
    kind: type === 'artists' ? 'Artist' : staffKind,
    count: meta.split(' · ').find((part) => COUNT_PATTERN.test(part)),
  }
}
