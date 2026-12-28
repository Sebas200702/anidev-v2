import { ACTIONS_ES } from './actions.es'
import { ANIME_ES } from './anime.es'
import { HOME_ES } from './home.es'
import { LANDING_ES } from './landing.es'

/** English text → es-419. */
export const spanishTexts: Record<string, string> = {
  ...ACTIONS_ES,
  ...HOME_ES,
  ...LANDING_ES,
  ...ANIME_ES,
}
