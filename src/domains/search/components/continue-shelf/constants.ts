/**
 * Constants of the home "continue" section.
 *
 * @module domains/search/components/continue-shelf/constants
 */
import type { ContinueMode } from './types'

/** Settings path of the display mode. */
export const CONTINUE_SETTING_PATH = 'site.home.continue'

/** Mode while nothing was chosen. */
export const DEFAULT_CONTINUE_MODE: ContinueMode = 'together'

/** Every mode the setting stores. */
export const CONTINUE_MODES: readonly ContinueMode[] = [
  'together',
  'separately',
  'anime',
  'manga',
  'off',
]

/** Cards per rail. */
export const CONTINUE_LIMIT = 20

/** From this share an episode or chapter counts as finished. */
export const FINISHED_SHARE = 0.95

/** Account list of recent progress. */
export const CONTINUE_ENDPOINT = '/api/user/continue'

/** Device record of the titles removed from the list, per account scope. */
export const DISMISSED_STORAGE_KEY = 'anidev:continue:dismissed'

/** Marker of the section root, shared with the home's order/visibility marks. */
export const CONTINUE_ROOT_SELECTOR = '[data-home-section="continue"]'
