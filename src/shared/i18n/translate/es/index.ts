import { ACTIONS_ES } from './actions.es'
import { ANIME_ES } from './anime.es'
import { CORE_CLIENT } from './core-client'
import { HOME_ES } from './home.es'
import { LANDING_ES } from './landing.es'
import { ACCOUNT_CLIENT, ACCOUNT_ES } from './account'
import { CALENDAR_CLIENT, CALENDAR_ES } from './calendar'
import { LIBRARY_CLIENT, LIBRARY_ES } from './library'
import { MANGA_CLIENT, MANGA_ES } from './manga'
import { NEWS_CLIENT, NEWS_ES } from './news'
import { PAGES_CLIENT, PAGES_ES } from './pages'
import { PARTY_CLIENT, PARTY_ES } from './party'
import { PLAYER_CLIENT, PLAYER_ES } from './player'
import { SEARCH_CLIENT, SEARCH_ES } from './search'
import { SHELL_CLIENT, SHELL_ES } from './shell'
import { TV_CLIENT, TV_ES } from './tv.es'
import { TV_MORE_CLIENT, TV_MORE_ES } from './tv-more.es'
import { TV_SIGN_IN_CLIENT, TV_SIGN_IN_ES } from './tv-sign-in.es'

/** English text → es-419. */
export const spanishTexts: Record<string, string> = {
  ...ACTIONS_ES,
  ...HOME_ES,
  ...LANDING_ES,
  ...ANIME_ES,
  ...MANGA_ES,
  ...CALENDAR_ES,
  ...LIBRARY_ES,
  ...SEARCH_ES,
  ...PLAYER_ES,
  ...PARTY_ES,
  ...ACCOUNT_ES,
  ...NEWS_ES,
  ...PAGES_ES,
  ...SHELL_ES,
  ...TV_ES,
  ...TV_SIGN_IN_ES,
  ...TV_MORE_ES,
}

/** The texts browser code draws. */
export const CLIENT_TEXTS: string[] = [
  CORE_CLIENT,
  MANGA_CLIENT,
  CALENDAR_CLIENT,
  LIBRARY_CLIENT,
  SEARCH_CLIENT,
  PLAYER_CLIENT,
  PARTY_CLIENT,
  ACCOUNT_CLIENT,
  NEWS_CLIENT,
  PAGES_CLIENT,
  SHELL_CLIENT,
  TV_CLIENT,
  TV_SIGN_IN_CLIENT,
  TV_MORE_CLIENT,
].flat()
