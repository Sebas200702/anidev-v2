/**
 * Brazilian Portuguese texts of the `search` area.
 *
 * @module shared/i18n/translate/pt/search
 */
import { SEARCH_DOSSIER_PT } from './dossier'
import { FILTERS_PT } from './filters'
import { IMAGE_PT } from './image'
import { PAGE_PT } from './page'
import { ROWS_PT } from './rows'
import { WELCOME_PT } from './welcome'

export const SEARCH_PT: Record<string, string> = {
  ...PAGE_PT,
  ...FILTERS_PT,
  ...ROWS_PT,
  ...IMAGE_PT,
  ...WELCOME_PT,
  ...SEARCH_DOSSIER_PT,
}
