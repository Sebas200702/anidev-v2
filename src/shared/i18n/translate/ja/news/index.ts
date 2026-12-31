/**
 * Japanese texts of the `news` area.
 *
 * @module shared/i18n/translate/ja/news
 */
import { CLIENT_1_JA } from './client-1'
import { CLIENT_2_JA } from './client-2'
import { PAGES_1_JA } from './pages-1'
import { PAGES_2_JA } from './pages-2'
import { PAGES_3_JA } from './pages-3'
import { PAGES_4_JA } from './pages-4'
import { PAGES_5_JA } from './pages-5'

export const NEWS_JA: Record<string, string> = {
  ...PAGES_1_JA,
  ...PAGES_2_JA,
  ...PAGES_3_JA,
  ...PAGES_4_JA,
  ...PAGES_5_JA,
  ...CLIENT_1_JA,
  ...CLIENT_2_JA,
}
