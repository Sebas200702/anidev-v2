/**
 * Catalog-specific parts of the top result card: context strip, headline
 * number, extra actions and backdrop art.
 *
 * @module domains/search/components/search-top-result/parts
 */
import { PARTS_COMPANIES } from './parts-companies'
import type { PartsOf } from './parts-helpers'
import { PARTS_MEDIA } from './parts-media'
import { PARTS_PEOPLE } from './parts-people'

export { rowRecordId } from './parts-helpers'

/** Parts per catalog; every preview field is optional (best effort). */
export const PARTS: PartsOf = {
  ...PARTS_MEDIA,
  ...PARTS_PEOPLE,
  ...PARTS_COMPANIES,
}
