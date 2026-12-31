/**
 * Italian texts of the `search` area.
 *
 * @module shared/i18n/translate/it/search
 */
import { SEARCH_DOSSIER_IT } from './dossier'
import { FILTERS_IT } from './filters'
import { IMAGE_IT } from './image'
import { PAGE_IT } from './page'
import { ROWS_IT } from './rows'
import { WELCOME_IT } from './welcome'

export const SEARCH_IT: Record<string, string> = {
  ...PAGE_IT,
  ...FILTERS_IT,
  ...ROWS_IT,
  ...IMAGE_IT,
  ...WELCOME_IT,
  ...SEARCH_DOSSIER_IT,
}
