/**
 * @module shared/i18n/translate/de
 */
import { ACCOUNT_DE } from './account'
import { ACTIONS_DE } from './actions.de'
import { ANIME_DE } from './anime.de'
import { CALENDAR_DE } from './calendar'
import { HOME_DE } from './home.de'
import { LANDING_DE } from './landing.de'
import { LIBRARY_DE } from './library'
import { MANGA_DE } from './manga'
import { NEWS_DE } from './news'
import { PAGES_DE } from './pages'
import { PARTY_DE } from './party'
import { PLAYER_DE } from './player'
import { SEARCH_DE } from './search'
import { SHELL_DE } from './shell'
import { TV_DE } from './tv.de'
import { TV_MORE_DE } from './tv-more.de'
import { TV_SIGN_IN_DE } from './tv-sign-in.de'

/** English text → German. */
export const germanTexts: Record<string, string> = {
  ...ACTIONS_DE,
  ...HOME_DE,
  ...LANDING_DE,
  ...ANIME_DE,
  ...MANGA_DE,
  ...CALENDAR_DE,
  ...LIBRARY_DE,
  ...SEARCH_DE,
  ...PLAYER_DE,
  ...PARTY_DE,
  ...ACCOUNT_DE,
  ...NEWS_DE,
  ...PAGES_DE,
  ...SHELL_DE,
  ...TV_DE,
  ...TV_SIGN_IN_DE,
  ...TV_MORE_DE,
}
