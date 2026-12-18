/**
 * Which rails the `site.home.continue` setting draws.
 *
 * @module domains/search/components/continue-shelf/mode
 */
import { readSetting } from '@settings/utils/settings-store'
import {
  CONTINUE_MODES,
  CONTINUE_SETTING_PATH,
  DEFAULT_CONTINUE_MODE,
} from './constants'
import type { ContinueMode, ContinueRail } from './types'

/** The stored mode; anything unknown falls back to the default. */
export const readContinueMode = (): ContinueMode => {
  const value = readSetting(CONTINUE_SETTING_PATH)
  return CONTINUE_MODES.find((mode) => mode === value) ?? DEFAULT_CONTINUE_MODE
}

/** The rails of a mode, in page order; `off` has none. */
export const getContinueRails = (mode: ContinueMode): ContinueRail[] => {
  switch (mode) {
    case 'together':
      return [{ id: 'all', kinds: ['anime', 'manga'] }]
    case 'separately':
      return [
        { id: 'anime', kinds: ['anime'] },
        { id: 'manga', kinds: ['manga'] },
      ]
    case 'anime':
      return [{ id: 'anime', kinds: ['anime'] }]
    case 'manga':
      return [{ id: 'manga', kinds: ['manga'] }]
    default:
      return []
  }
}
