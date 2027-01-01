/**
 * @module shared/i18n/translate/ja
 */
import { ACCOUNT_JA } from './account'
import { ACTIONS_JA } from './actions.ja'
import { ANIME_JA } from './anime.ja'
import { CALENDAR_JA } from './calendar'
import { HOME_JA } from './home.ja'
import { LANDING_JA } from './landing.ja'
import { LIBRARY_JA } from './library'
import { MANGA_JA } from './manga'
import { NEWS_JA } from './news'
import { PAGES_JA } from './pages'
import { PARTY_JA } from './party'
import { PLAYER_JA } from './player'
import { SEARCH_JA } from './search'
import { SHELL_JA } from './shell'
import { TV_JA } from './tv.ja'
import { TV_MORE_JA } from './tv-more.ja'
import { TV_SIGN_IN_JA } from './tv-sign-in.ja'

/** English text → Japanese. */
export const japaneseTexts: Record<string, string> = {
  ...ACTIONS_JA,
  ...HOME_JA,
  ...LANDING_JA,
  ...ANIME_JA,
  ...MANGA_JA,
  ...CALENDAR_JA,
  ...LIBRARY_JA,
  ...SEARCH_JA,
  ...PLAYER_JA,
  ...PARTY_JA,
  ...ACCOUNT_JA,
  ...NEWS_JA,
  ...PAGES_JA,
  ...SHELL_JA,
  ...TV_JA,
  ...TV_SIGN_IN_JA,
  ...TV_MORE_JA,
}
