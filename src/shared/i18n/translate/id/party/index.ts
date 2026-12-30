/**
 * Indonesian texts of the `party` area.
 *
 * @module shared/i18n/translate/id/party
 */
import { DOOR_ID } from './door'
import { LOBBY_ID } from './lobby'
import { PANEL_ID } from './panel'
import { ROOM_ID } from './room'
import { RULES_ID } from './rules'
import { SESSION_ID } from './session'
import { SHOWCASE_ID } from './showcase'

export const PARTY_ID: Record<string, string> = {
  ...LOBBY_ID,
  ...DOOR_ID,
  ...SHOWCASE_ID,
  ...PANEL_ID,
  ...ROOM_ID,
  ...RULES_ID,
  ...SESSION_ID,
}
