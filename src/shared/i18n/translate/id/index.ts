/**
 * @module shared/i18n/translate/id
 */
import { ACCOUNT_ID } from './account'
import { ACTIONS_ID } from './actions.id'
import { ANIME_ID } from './anime.id'
import { CALENDAR_ID } from './calendar'
import { HOME_ID } from './home.id'
import { LANDING_ID } from './landing.id'
import { LIBRARY_ID } from './library'
import { MANGA_ID } from './manga'
import { NEWS_ID } from './news'
import { PAGES_ID } from './pages'
import { PARTY_ID } from './party'
import { PLAYER_ID } from './player'
import { SEARCH_ID } from './search'
import { SHELL_ID } from './shell'
import { TV_ID } from './tv.id'
import { TV_MORE_ID } from './tv-more.id'
import { TV_SIGN_IN_ID } from './tv-sign-in.id'

/** English text → Indonesian. */
export const indonesianTexts: Record<string, string> = {
  ...ACTIONS_ID,
  ...HOME_ID,
  ...LANDING_ID,
  ...ANIME_ID,
  ...MANGA_ID,
  ...CALENDAR_ID,
  ...LIBRARY_ID,
  ...SEARCH_ID,
  ...PLAYER_ID,
  ...PARTY_ID,
  ...ACCOUNT_ID,
  ...NEWS_ID,
  ...PAGES_ID,
  ...SHELL_ID,
  ...TV_ID,
  ...TV_SIGN_IN_ID,
  ...TV_MORE_ID,
}
