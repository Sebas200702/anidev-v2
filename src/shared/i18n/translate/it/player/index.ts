/** Italian texts of the player. */
import { QUEUE_1_IT } from './queue-1.it'
import { QUEUE_2_IT } from './queue-2.it'
import { CAST_IT } from './cast.it'
import { BARS_1_IT } from './bars-1.it'
import { BARS_2_IT } from './bars-2.it'
import { BARS_3_IT } from './bars-3.it'
import { SETTINGS_1_IT } from './settings-1.it'
import { SETTINGS_2_IT } from './settings-2.it'
import { SETTINGS_3_IT } from './settings-3.it'
import { ENHANCE_IT } from './enhance.it'
import { LYRICS_1_IT } from './lyrics-1.it'
import { LYRICS_2_IT } from './lyrics-2.it'
import { MANGA_1_IT } from './manga-1.it'
import { MANGA_2_IT } from './manga-2.it'
import { MISC_IT } from './misc.it'
import { EXTRA_IT } from './extra.it'
import { SERVER_IT } from './server.it'

const BROWSER_IT: Record<string, string> = {
  ...QUEUE_1_IT,
  ...QUEUE_2_IT,
  ...CAST_IT,
  ...BARS_1_IT,
  ...BARS_2_IT,
  ...BARS_3_IT,
  ...SETTINGS_1_IT,
  ...SETTINGS_2_IT,
  ...SETTINGS_3_IT,
  ...ENHANCE_IT,
  ...LYRICS_1_IT,
  ...LYRICS_2_IT,
  ...MANGA_1_IT,
  ...MANGA_2_IT,
  ...MISC_IT,
  ...EXTRA_IT,
}

export const PLAYER_IT: Record<string, string> = {
  ...BROWSER_IT,
  ...SERVER_IT,
}
