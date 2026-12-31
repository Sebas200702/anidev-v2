/**
 * Indonesian texts of the `news` area.
 *
 * @module shared/i18n/translate/id/news
 */
import { CLIENT_1_ID } from './client-1'
import { CLIENT_2_ID } from './client-2'
import { PAGES_1_ID } from './pages-1'
import { PAGES_2_ID } from './pages-2'
import { PAGES_3_ID } from './pages-3'
import { PAGES_4_ID } from './pages-4'
import { PAGES_5_ID } from './pages-5'

export const NEWS_ID: Record<string, string> = {
  ...PAGES_1_ID,
  ...PAGES_2_ID,
  ...PAGES_3_ID,
  ...PAGES_4_ID,
  ...PAGES_5_ID,
  ...CLIENT_1_ID,
  ...CLIENT_2_ID,
}
