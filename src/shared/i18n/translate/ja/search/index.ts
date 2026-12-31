/**
 * Japanese texts of the `search` area.
 *
 * @module shared/i18n/translate/ja/search
 */
import { SEARCH_DOSSIER_JA } from './dossier'
import { FILTERS_JA } from './filters'
import { IMAGE_JA } from './image'
import { PAGE_JA } from './page'
import { ROWS_JA } from './rows'
import { WELCOME_JA } from './welcome'

export const SEARCH_JA: Record<string, string> = {
  ...PAGE_JA,
  ...FILTERS_JA,
  ...ROWS_JA,
  ...IMAGE_JA,
  ...WELCOME_JA,
  ...SEARCH_DOSSIER_JA,
}
