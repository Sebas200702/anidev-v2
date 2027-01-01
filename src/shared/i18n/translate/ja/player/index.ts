/** Japanese texts of the player. */
import { QUEUE_1_JA } from './queue-1.ja'
import { QUEUE_2_JA } from './queue-2.ja'
import { CAST_JA } from './cast.ja'
import { BARS_1_JA } from './bars-1.ja'
import { BARS_2_JA } from './bars-2.ja'
import { BARS_3_JA } from './bars-3.ja'
import { SETTINGS_1_JA } from './settings-1.ja'
import { SETTINGS_2_JA } from './settings-2.ja'
import { SETTINGS_3_JA } from './settings-3.ja'
import { ENHANCE_JA } from './enhance.ja'
import { LYRICS_1_JA } from './lyrics-1.ja'
import { LYRICS_2_JA } from './lyrics-2.ja'
import { MANGA_1_JA } from './manga-1.ja'
import { MANGA_2_JA } from './manga-2.ja'
import { MISC_JA } from './misc.ja'
import { EXTRA_JA } from './extra.ja'
import { SERVER_JA } from './server.ja'

const BROWSER_JA: Record<string, string> = {
  ...QUEUE_1_JA,
  ...QUEUE_2_JA,
  ...CAST_JA,
  ...BARS_1_JA,
  ...BARS_2_JA,
  ...BARS_3_JA,
  ...SETTINGS_1_JA,
  ...SETTINGS_2_JA,
  ...SETTINGS_3_JA,
  ...ENHANCE_JA,
  ...LYRICS_1_JA,
  ...LYRICS_2_JA,
  ...MANGA_1_JA,
  ...MANGA_2_JA,
  ...MISC_JA,
  ...EXTRA_JA,
}

export const PLAYER_JA: Record<string, string> = {
  ...BROWSER_JA,
  ...SERVER_JA,
}
