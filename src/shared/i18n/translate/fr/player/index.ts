/** French texts of the player. */
import { QUEUE_1_FR } from './queue-1.fr'
import { QUEUE_2_FR } from './queue-2.fr'
import { CAST_FR } from './cast.fr'
import { BARS_1_FR } from './bars-1.fr'
import { BARS_2_FR } from './bars-2.fr'
import { BARS_3_FR } from './bars-3.fr'
import { SETTINGS_1_FR } from './settings-1.fr'
import { SETTINGS_2_FR } from './settings-2.fr'
import { SETTINGS_3_FR } from './settings-3.fr'
import { ENHANCE_FR } from './enhance.fr'
import { LYRICS_1_FR } from './lyrics-1.fr'
import { LYRICS_2_FR } from './lyrics-2.fr'
import { MANGA_1_FR } from './manga-1.fr'
import { MANGA_2_FR } from './manga-2.fr'
import { MISC_FR } from './misc.fr'
import { EXTRA_FR } from './extra.fr'
import { SERVER_FR } from './server.fr'

const BROWSER_FR: Record<string, string> = {
  ...QUEUE_1_FR,
  ...QUEUE_2_FR,
  ...CAST_FR,
  ...BARS_1_FR,
  ...BARS_2_FR,
  ...BARS_3_FR,
  ...SETTINGS_1_FR,
  ...SETTINGS_2_FR,
  ...SETTINGS_3_FR,
  ...ENHANCE_FR,
  ...LYRICS_1_FR,
  ...LYRICS_2_FR,
  ...MANGA_1_FR,
  ...MANGA_2_FR,
  ...MISC_FR,
  ...EXTRA_FR,
}

export const PLAYER_FR: Record<string, string> = {
  ...BROWSER_FR,
  ...SERVER_FR,
}
