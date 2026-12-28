/**
 * Spanish texts of the `manga` area, the anime calendar included.
 *
 * @module shared/i18n/translate/es/manga
 */
import { ANIME } from './anime'
import { CALENDAR } from './calendar'
import { CLIENT } from './client-keys'
import { PAGES } from './pages'
import { SHOWCASE } from './showcase'
import { TIME } from './time'

export const MANGA_ES: Record<string, string> = {
  ...PAGES,
  ...ANIME,
  ...CALENDAR,
  ...TIME,
  ...SHOWCASE,
}

/** Texts of this area that browser scripts or islands draw. */
export const MANGA_CLIENT: string[] = CLIENT
