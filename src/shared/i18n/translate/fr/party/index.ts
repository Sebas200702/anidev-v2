/**
 * French texts of the `party` area.
 *
 * @module shared/i18n/translate/fr/party
 */
import { DOOR_FR } from './door'
import { LOBBY_FR } from './lobby'
import { PANEL_FR } from './panel'
import { ROOM_FR } from './room'
import { RULES_FR } from './rules'
import { SESSION_FR } from './session'
import { SHOWCASE_FR } from './showcase'

export const PARTY_FR: Record<string, string> = {
  ...LOBBY_FR,
  ...DOOR_FR,
  ...SHOWCASE_FR,
  ...PANEL_FR,
  ...ROOM_FR,
  ...RULES_FR,
  ...SESSION_FR,
}
