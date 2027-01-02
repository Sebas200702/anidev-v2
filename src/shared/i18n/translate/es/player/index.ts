/** Spanish texts of the player. */
import { QUEUE_1_ES } from './queue-1.es'
import { QUEUE_2_ES } from './queue-2.es'
import { CAST_ES } from './cast.es'
import { BARS_1_ES } from './bars-1.es'
import { BARS_2_ES } from './bars-2.es'
import { BARS_3_ES } from './bars-3.es'
import { SETTINGS_1_ES } from './settings-1.es'
import { SETTINGS_2_ES } from './settings-2.es'
import { SETTINGS_3_ES } from './settings-3.es'
import { ENHANCE_ES } from './enhance.es'
import { LYRICS_1_ES } from './lyrics-1.es'
import { LYRICS_2_ES } from './lyrics-2.es'
import { MANGA_1_ES } from './manga-1.es'
import { MANGA_2_ES } from './manga-2.es'
import { MISC_ES } from './misc.es'
import { EXTRA_ES } from './extra.es'
import { SERVER_ES } from './server.es'
import { PLAYER_REUSED } from './reused'

const CLIENT_ES: Record<string, string> = {
  ...QUEUE_1_ES,
  ...QUEUE_2_ES,
  ...CAST_ES,
  ...BARS_1_ES,
  ...BARS_2_ES,
  ...BARS_3_ES,
  ...SETTINGS_1_ES,
  ...SETTINGS_2_ES,
  ...SETTINGS_3_ES,
  ...ENHANCE_ES,
  ...LYRICS_1_ES,
  ...LYRICS_2_ES,
  ...MANGA_1_ES,
  ...MANGA_2_ES,
  ...MISC_ES,
  ...EXTRA_ES,
}

export const PLAYER_ES: Record<string, string> = {
  ...CLIENT_ES,
  ...SERVER_ES,
}

export const PLAYER_CLIENT: string[] = [
  ...Object.keys(CLIENT_ES),
  ...PLAYER_REUSED,
]
