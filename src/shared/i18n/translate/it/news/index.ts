/**
 * Italian texts of the `news` area.
 *
 * @module shared/i18n/translate/it/news
 */
import { CLIENT_1_IT } from './client-1'
import { CLIENT_2_IT } from './client-2'
import { PAGES_1_IT } from './pages-1'
import { PAGES_2_IT } from './pages-2'
import { PAGES_3_IT } from './pages-3'
import { PAGES_4_IT } from './pages-4'
import { PAGES_5_IT } from './pages-5'

export const NEWS_IT: Record<string, string> = {
  ...PAGES_1_IT,
  ...PAGES_2_IT,
  ...PAGES_3_IT,
  ...PAGES_4_IT,
  ...PAGES_5_IT,
  ...CLIENT_1_IT,
  ...CLIENT_2_IT,
}
