/**
 * Japanese texts of the `manga` area, the anime calendar included.
 *
 * @module shared/i18n/translate/ja/manga
 */
import { ANIME } from './anime'
import { CALENDAR } from './calendar'
import { PAGES } from './pages'
import { SHOWCASE } from './showcase'
import { TIME } from './time'

export const MANGA_JA: Record<string, string> = {
  ...PAGES,
  ...ANIME,
  ...CALENDAR,
  ...TIME,
  ...SHOWCASE,
}
