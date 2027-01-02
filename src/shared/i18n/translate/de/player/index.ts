/** German texts of the player. */
import { QUEUE_1_DE } from './queue-1.de'
import { QUEUE_2_DE } from './queue-2.de'
import { CAST_DE } from './cast.de'
import { BARS_1_DE } from './bars-1.de'
import { BARS_2_DE } from './bars-2.de'
import { BARS_3_DE } from './bars-3.de'
import { SETTINGS_1_DE } from './settings-1.de'
import { SETTINGS_2_DE } from './settings-2.de'
import { SETTINGS_3_DE } from './settings-3.de'
import { ENHANCE_DE } from './enhance.de'
import { LYRICS_1_DE } from './lyrics-1.de'
import { LYRICS_2_DE } from './lyrics-2.de'
import { MANGA_1_DE } from './manga-1.de'
import { MANGA_2_DE } from './manga-2.de'
import { MISC_DE } from './misc.de'
import { EXTRA_DE } from './extra.de'
import { SERVER_DE } from './server.de'

const BROWSER_DE: Record<string, string> = {
  ...QUEUE_1_DE,
  ...QUEUE_2_DE,
  ...CAST_DE,
  ...BARS_1_DE,
  ...BARS_2_DE,
  ...BARS_3_DE,
  ...SETTINGS_1_DE,
  ...SETTINGS_2_DE,
  ...SETTINGS_3_DE,
  ...ENHANCE_DE,
  ...LYRICS_1_DE,
  ...LYRICS_2_DE,
  ...MANGA_1_DE,
  ...MANGA_2_DE,
  ...MISC_DE,
  ...EXTRA_DE,
}

export const PLAYER_DE: Record<string, string> = {
  ...BROWSER_DE,
  ...SERVER_DE,
}
