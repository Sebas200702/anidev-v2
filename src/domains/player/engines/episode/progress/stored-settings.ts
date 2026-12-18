/**
 * The two list settings sent along with each watch-progress save.
 *
 * @module domains/player/engines/episode/progress/stored-settings
 */
import { readSetting } from '@settings/utils/settings-store'
import type { WatchProgressSettings } from './payload'

/** "An episode counts from" runs from 70 % to 100 %. */
const SHARE_BOUNDS = { min: 0.7, max: 1 }

/** "Move them as I watch or read" is on until the person turns it off. */
export const readStoredProgressSettings = (): WatchProgressSettings => {
  const move = readSetting('site.lists.moveAsIWatch')
  const from = readSetting('site.lists.completionThreshold')
  return {
    moveInList: typeof move === 'boolean' ? move : true,
    ...(typeof from === 'number' &&
      from >= SHARE_BOUNDS.min &&
      from <= SHARE_BOUNDS.max && { completionThreshold: from }),
  }
}
