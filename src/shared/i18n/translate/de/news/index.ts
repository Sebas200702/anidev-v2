/**
 * German texts of the `news` area.
 *
 * @module shared/i18n/translate/de/news
 */
import { CLIENT_1_DE } from './client-1'
import { CLIENT_2_DE } from './client-2'
import { PAGES_1_DE } from './pages-1'
import { PAGES_2_DE } from './pages-2'
import { PAGES_3_DE } from './pages-3'
import { PAGES_4_DE } from './pages-4'
import { PAGES_5_DE } from './pages-5'

export const NEWS_DE: Record<string, string> = {
  ...PAGES_1_DE,
  ...PAGES_2_DE,
  ...PAGES_3_DE,
  ...PAGES_4_DE,
  ...PAGES_5_DE,
  ...CLIENT_1_DE,
  ...CLIENT_2_DE,
}
