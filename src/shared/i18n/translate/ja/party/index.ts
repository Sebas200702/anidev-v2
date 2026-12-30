/**
 * Japanese texts of the `party` area.
 *
 * @module shared/i18n/translate/ja/party
 */
import { DOOR_JA } from './door'
import { LOBBY_JA } from './lobby'
import { PANEL_JA } from './panel'
import { ROOM_JA } from './room'
import { RULES_JA } from './rules'
import { SESSION_JA } from './session'
import { SHOWCASE_JA } from './showcase'

export const PARTY_JA: Record<string, string> = {
  ...LOBBY_JA,
  ...DOOR_JA,
  ...SHOWCASE_JA,
  ...PANEL_JA,
  ...ROOM_JA,
  ...RULES_JA,
  ...SESSION_JA,
}
