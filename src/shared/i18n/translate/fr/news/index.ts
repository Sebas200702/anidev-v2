/**
 * French texts of the `news` area.
 *
 * @module shared/i18n/translate/fr/news
 */
import { CLIENT_1_FR } from './client-1'
import { CLIENT_2_FR } from './client-2'
import { PAGES_1_FR } from './pages-1'
import { PAGES_2_FR } from './pages-2'
import { PAGES_3_FR } from './pages-3'
import { PAGES_4_FR } from './pages-4'
import { PAGES_5_FR } from './pages-5'

export const NEWS_FR: Record<string, string> = {
  ...PAGES_1_FR,
  ...PAGES_2_FR,
  ...PAGES_3_FR,
  ...PAGES_4_FR,
  ...PAGES_5_FR,
  ...CLIENT_1_FR,
  ...CLIENT_2_FR,
}
