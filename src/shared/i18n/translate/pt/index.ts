/**
 * @module shared/i18n/translate/pt
 */
import { ACCOUNT_PT } from './account'
import { ACTIONS_PT } from './actions.pt'
import { ANIME_PT } from './anime.pt'
import { CALENDAR_PT } from './calendar'
import { HOME_PT } from './home.pt'
import { LANDING_PT } from './landing.pt'
import { LIBRARY_PT } from './library'
import { MANGA_PT } from './manga'
import { NEWS_PT } from './news'
import { PAGES_PT } from './pages'
import { PARTY_PT } from './party'
import { PLAYER_PT } from './player'
import { SEARCH_PT } from './search'
import { SHELL_PT } from './shell'
import { TV_PT } from './tv.pt'
import { TV_MORE_PT } from './tv-more.pt'
import { TV_SIGN_IN_PT } from './tv-sign-in.pt'

/** English text → pt-BR. */
export const portugueseTexts: Record<string, string> = {
  ...ACTIONS_PT,
  ...HOME_PT,
  ...LANDING_PT,
  ...ANIME_PT,
  ...MANGA_PT,
  ...CALENDAR_PT,
  ...LIBRARY_PT,
  ...SEARCH_PT,
  ...PLAYER_PT,
  ...PARTY_PT,
  ...ACCOUNT_PT,
  ...NEWS_PT,
  ...PAGES_PT,
  ...SHELL_PT,
  ...TV_PT,
  ...TV_SIGN_IN_PT,
  ...TV_MORE_PT,
}
