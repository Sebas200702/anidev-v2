/**
 * German texts of the `search` area.
 *
 * @module shared/i18n/translate/de/search
 */
import { SEARCH_DOSSIER_DE } from './dossier'
import { FILTERS_DE } from './filters'
import { IMAGE_DE } from './image'
import { PAGE_DE } from './page'
import { ROWS_DE } from './rows'
import { WELCOME_DE } from './welcome'

export const SEARCH_DE: Record<string, string> = {
  ...PAGE_DE,
  ...FILTERS_DE,
  ...ROWS_DE,
  ...IMAGE_DE,
  ...WELCOME_DE,
  ...SEARCH_DOSSIER_DE,
}
