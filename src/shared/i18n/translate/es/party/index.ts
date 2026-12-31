/**
 * Spanish texts of the `party` area.
 *
 * @module shared/i18n/translate/es/party
 */
import { DOOR_ES } from './door'
import { LOBBY_ES } from './lobby'
import { PANEL_ES } from './panel'
import { ROOM_ES } from './room'
import { RULES_ES } from './rules'
import { SESSION_ES } from './session'
import { SHOWCASE_ES } from './showcase'

const DRAWN_IN_BROWSER = { ...PANEL_ES, ...ROOM_ES, ...RULES_ES, ...SESSION_ES }

export const PARTY_ES: Record<string, string> = {
  ...LOBBY_ES,
  ...DOOR_ES,
  ...SHOWCASE_ES,
  ...DRAWN_IN_BROWSER,
}

/** Texts of this area that browser scripts or islands draw. */
export const PARTY_CLIENT: string[] = [
  ...Object.keys(DRAWN_IN_BROWSER),
  // Defined by other areas.
  'Anime',
  'Manga',
  'Next',
  'Previous',
  'Queue',
  'Remove',
  'Retry',
  'Trailer',
  'Try again',
  'Undo',
]
