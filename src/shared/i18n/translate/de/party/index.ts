/**
 * German texts of the `party` area.
 *
 * @module shared/i18n/translate/de/party
 */
import { DOOR_DE } from './door'
import { LOBBY_DE } from './lobby'
import { PANEL_DE } from './panel'
import { ROOM_DE } from './room'
import { RULES_DE } from './rules'
import { SESSION_DE } from './session'
import { SHOWCASE_DE } from './showcase'

export const PARTY_DE: Record<string, string> = {
  ...LOBBY_DE,
  ...DOOR_DE,
  ...SHOWCASE_DE,
  ...PANEL_DE,
  ...ROOM_DE,
  ...RULES_DE,
  ...SESSION_DE,
}
