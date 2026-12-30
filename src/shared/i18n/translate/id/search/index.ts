/**
 * Indonesian texts of the `search` area.
 *
 * @module shared/i18n/translate/id/search
 */
import { SEARCH_DOSSIER_ID } from './dossier'
import { FILTERS_ID } from './filters'
import { IMAGE_ID } from './image'
import { PAGE_ID } from './page'
import { ROWS_ID } from './rows'
import { WELCOME_ID } from './welcome'

export const SEARCH_ID: Record<string, string> = {
  ...PAGE_ID,
  ...FILTERS_ID,
  ...ROWS_ID,
  ...IMAGE_ID,
  ...WELCOME_ID,
  ...SEARCH_DOSSIER_ID,
}
