/**
 * @module shared/i18n/translate/fr
 */
import { ACCOUNT_FR } from './account'
import { ACTIONS_FR } from './actions.fr'
import { ANIME_FR } from './anime.fr'
import { CALENDAR_FR } from './calendar'
import { HOME_FR } from './home.fr'
import { LANDING_FR } from './landing.fr'
import { LIBRARY_FR } from './library'
import { MANGA_FR } from './manga'
import { NEWS_FR } from './news'
import { PAGES_FR } from './pages'
import { PARTY_FR } from './party'
import { PLAYER_FR } from './player'
import { SEARCH_FR } from './search'
import { SHELL_FR } from './shell'
import { TV_FR } from './tv.fr'
import { TV_MORE_FR } from './tv-more.fr'
import { TV_SIGN_IN_FR } from './tv-sign-in.fr'

/** English text → French. */
export const frenchTexts: Record<string, string> = {
  ...ACTIONS_FR,
  ...HOME_FR,
  ...LANDING_FR,
  ...ANIME_FR,
  ...MANGA_FR,
  ...CALENDAR_FR,
  ...LIBRARY_FR,
  ...SEARCH_FR,
  ...PLAYER_FR,
  ...PARTY_FR,
  ...ACCOUNT_FR,
  ...NEWS_FR,
  ...PAGES_FR,
  ...SHELL_FR,
  ...TV_FR,
  ...TV_SIGN_IN_FR,
  ...TV_MORE_FR,
}
