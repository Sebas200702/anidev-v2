/**
 * Portuguese texts of the `party` area.
 *
 * @module shared/i18n/translate/pt/party
 */
import { DOOR_PT } from './door'
import { LOBBY_PT } from './lobby'
import { PANEL_PT } from './panel'
import { ROOM_PT } from './room'
import { RULES_PT } from './rules'
import { SESSION_PT } from './session'
import { SHOWCASE_PT } from './showcase'

export const PARTY_PT: Record<string, string> = {
  ...LOBBY_PT,
  ...DOOR_PT,
  ...SHOWCASE_PT,
  ...PANEL_PT,
  ...ROOM_PT,
  ...RULES_PT,
  ...SESSION_PT,
}
