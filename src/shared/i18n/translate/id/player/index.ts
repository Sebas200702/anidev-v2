/** Indonesian texts of the player. */
import { QUEUE_1_ID } from './queue-1.id'
import { QUEUE_2_ID } from './queue-2.id'
import { CAST_ID } from './cast.id'
import { BARS_1_ID } from './bars-1.id'
import { BARS_2_ID } from './bars-2.id'
import { BARS_3_ID } from './bars-3.id'
import { SETTINGS_1_ID } from './settings-1.id'
import { SETTINGS_2_ID } from './settings-2.id'
import { SETTINGS_3_ID } from './settings-3.id'
import { ENHANCE_ID } from './enhance.id'
import { LYRICS_1_ID } from './lyrics-1.id'
import { LYRICS_2_ID } from './lyrics-2.id'
import { MANGA_1_ID } from './manga-1.id'
import { MANGA_2_ID } from './manga-2.id'
import { MISC_ID } from './misc.id'
import { EXTRA_ID } from './extra.id'
import { SERVER_ID } from './server.id'

const BROWSER_ID: Record<string, string> = {
  ...QUEUE_1_ID,
  ...QUEUE_2_ID,
  ...CAST_ID,
  ...BARS_1_ID,
  ...BARS_2_ID,
  ...BARS_3_ID,
  ...SETTINGS_1_ID,
  ...SETTINGS_2_ID,
  ...SETTINGS_3_ID,
  ...ENHANCE_ID,
  ...LYRICS_1_ID,
  ...LYRICS_2_ID,
  ...MANGA_1_ID,
  ...MANGA_2_ID,
  ...MISC_ID,
  ...EXTRA_ID,
}

export const PLAYER_ID: Record<string, string> = {
  ...BROWSER_ID,
  ...SERVER_ID,
}
