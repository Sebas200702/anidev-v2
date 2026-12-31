/**
 * Spanish texts of the `search` area.
 *
 * @module shared/i18n/translate/es/search
 */
import { SEARCH_DOSSIER_ES } from './dossier'
import { FILTERS_ES } from './filters'
import { IMAGE_ES } from './image'
import { PAGE_ES } from './page'
import { ROWS_ES } from './rows'
import { WELCOME_ES } from './welcome'

export * from './client'

export const SEARCH_ES: Record<string, string> = {
  ...PAGE_ES,
  ...FILTERS_ES,
  ...ROWS_ES,
  ...IMAGE_ES,
  ...WELCOME_ES,
  ...SEARCH_DOSSIER_ES,
}
