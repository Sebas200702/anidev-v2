/**
 * Portuguese texts of the `news` area.
 *
 * @module shared/i18n/translate/pt/news
 */
import { CLIENT_1_PT } from './client-1'
import { CLIENT_2_PT } from './client-2'
import { PAGES_1_PT } from './pages-1'
import { PAGES_2_PT } from './pages-2'
import { PAGES_3_PT } from './pages-3'
import { PAGES_4_PT } from './pages-4'
import { PAGES_5_PT } from './pages-5'

export const NEWS_PT: Record<string, string> = {
  ...PAGES_1_PT,
  ...PAGES_2_PT,
  ...PAGES_3_PT,
  ...PAGES_4_PT,
  ...PAGES_5_PT,
  ...CLIENT_1_PT,
  ...CLIENT_2_PT,
}
