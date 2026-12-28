/**
 * Text of the studio and magazine cards and rows.
 *
 * @module domains/search/components/search-producer-card/helpers
 */
import type { SearchResultRow } from '@search/mappers/search-result-row'

/** Fact of the row's meta line that counts its works. */
const COUNT_PATTERN = /^[\d,]+ (titles|manga)$/i

/** The kind (`STUDIO`, `MAGAZINE`) and the work count of a company row. */
export const getCompanyFacts = ({
  tag,
  meta,
}: Pick<SearchResultRow, 'tag' | 'meta'>) => ({
  kind: tag,
  count: meta.split(' · ').find((part) => COUNT_PATTERN.test(part)),
})
