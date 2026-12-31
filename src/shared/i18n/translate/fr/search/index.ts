/**
 * French texts of the `search` area.
 *
 * @module shared/i18n/translate/fr/search
 */
import { SEARCH_DOSSIER_FR } from './dossier'
import { FILTERS_FR } from './filters'
import { IMAGE_FR } from './image'
import { PAGE_FR } from './page'
import { ROWS_FR } from './rows'
import { WELCOME_FR } from './welcome'

export const SEARCH_FR: Record<string, string> = {
  ...PAGE_FR,
  ...FILTERS_FR,
  ...ROWS_FR,
  ...IMAGE_FR,
  ...WELCOME_FR,
  ...SEARCH_DOSSIER_FR,
}
