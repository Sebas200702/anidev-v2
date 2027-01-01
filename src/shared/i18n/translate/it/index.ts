/**
 * @module shared/i18n/translate/it
 */
import { ACCOUNT_IT } from './account'
import { ACTIONS_IT } from './actions.it'
import { ANIME_IT } from './anime.it'
import { CALENDAR_IT } from './calendar'
import { HOME_IT } from './home.it'
import { LANDING_IT } from './landing.it'
import { LIBRARY_IT } from './library'
import { MANGA_IT } from './manga'
import { NEWS_IT } from './news'
import { PAGES_IT } from './pages'
import { PARTY_IT } from './party'
import { PLAYER_IT } from './player'
import { SEARCH_IT } from './search'
import { SHELL_IT } from './shell'
import { TV_IT } from './tv.it'
import { TV_MORE_IT } from './tv-more.it'
import { TV_SIGN_IN_IT } from './tv-sign-in.it'

/** English text → Italian. */
export const italianTexts: Record<string, string> = {
  ...ACTIONS_IT,
  ...HOME_IT,
  ...LANDING_IT,
  ...ANIME_IT,
  ...MANGA_IT,
  ...CALENDAR_IT,
  ...LIBRARY_IT,
  ...SEARCH_IT,
  ...PLAYER_IT,
  ...PARTY_IT,
  ...ACCOUNT_IT,
  ...NEWS_IT,
  ...PAGES_IT,
  ...SHELL_IT,
  ...TV_IT,
  ...TV_SIGN_IN_IT,
  ...TV_MORE_IT,
}
