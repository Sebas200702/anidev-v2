/**
 * Italian texts of the `party` area.
 *
 * @module shared/i18n/translate/it/party
 */
import { DOOR_IT } from './door'
import { LOBBY_IT } from './lobby'
import { PANEL_IT } from './panel'
import { ROOM_IT } from './room'
import { RULES_IT } from './rules'
import { SESSION_IT } from './session'
import { SHOWCASE_IT } from './showcase'

export const PARTY_IT: Record<string, string> = {
  ...LOBBY_IT,
  ...DOOR_IT,
  ...SHOWCASE_IT,
  ...PANEL_IT,
  ...ROOM_IT,
  ...RULES_IT,
  ...SESSION_IT,
}
