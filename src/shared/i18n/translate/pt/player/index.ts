/** Brazilian Portuguese texts of the player. */
import { QUEUE_1_PT } from './queue-1.pt'
import { QUEUE_2_PT } from './queue-2.pt'
import { CAST_PT } from './cast.pt'
import { BARS_1_PT } from './bars-1.pt'
import { BARS_2_PT } from './bars-2.pt'
import { BARS_3_PT } from './bars-3.pt'
import { SETTINGS_1_PT } from './settings-1.pt'
import { SETTINGS_2_PT } from './settings-2.pt'
import { SETTINGS_3_PT } from './settings-3.pt'
import { ENHANCE_PT } from './enhance.pt'
import { LYRICS_1_PT } from './lyrics-1.pt'
import { LYRICS_2_PT } from './lyrics-2.pt'
import { MANGA_1_PT } from './manga-1.pt'
import { MANGA_2_PT } from './manga-2.pt'
import { MISC_PT } from './misc.pt'
import { EXTRA_PT } from './extra.pt'
import { SERVER_PT } from './server.pt'

const BROWSER_PT: Record<string, string> = {
  ...QUEUE_1_PT,
  ...QUEUE_2_PT,
  ...CAST_PT,
  ...BARS_1_PT,
  ...BARS_2_PT,
  ...BARS_3_PT,
  ...SETTINGS_1_PT,
  ...SETTINGS_2_PT,
  ...SETTINGS_3_PT,
  ...ENHANCE_PT,
  ...LYRICS_1_PT,
  ...LYRICS_2_PT,
  ...MANGA_1_PT,
  ...MANGA_2_PT,
  ...MISC_PT,
  ...EXTRA_PT,
}

export const PLAYER_PT: Record<string, string> = {
  ...BROWSER_PT,
  ...SERVER_PT,
}
