/**
 * Whether this viewer/source may contribute at all.
 *
 * @module domains/player/scene-contribute/conditions
 */
import { readSetting } from '@settings/utils/settings-store'
import type { ContributeDevice, ContributeTarget } from './types'

/** Legacy localStorage opt-out, still honoured when the setting was never chosen. */
export const CONTRIBUTE_PREF_KEY = 'anidev:image-search-contribute'

/** Everything `canContribute` looks at. */
export interface ContributeConditions {
  target: Pick<ContributeTarget, 'url' | 'format'>
  isCasting: boolean
  optedIn: boolean
  saveData: boolean
  origin: string
}

/** Settings path of the "Help improve image search" switch. */
export const CONTRIBUTE_SETTING = 'site.privacy.imageSearch'

/**
 * Opt-in preference, default on. The settings switch wins (it also works for
 * visitors); without a choice, only an explicit legacy `'0'`/`'false'` is off.
 */
export const readOptedIn = (storage?: Pick<Storage, 'getItem'>): boolean => {
  try {
    const chosen = readSetting(CONTRIBUTE_SETTING)
    if (typeof chosen === 'boolean') return chosen
    const value = (storage ?? localStorage).getItem(CONTRIBUTE_PREF_KEY)
    return value !== '0' && value !== 'false'
  } catch {
    return true
  }
}

/** `navigator.connection.saveData`. */
export const readSaveData = (): boolean =>
  typeof navigator !== 'undefined' &&
  (navigator as { connection?: { saveData?: boolean } }).connection
    ?.saveData === true

/** `coarse` on touch-first devices, `fine` otherwise. */
export const readDevice = (): ContributeDevice =>
  typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches
    ? 'coarse'
    : 'fine'

const isStreamHls = (url: string, format: string, origin: string): boolean => {
  if (format.toLowerCase() !== 'hls') return false
  try {
    const parsed = new URL(url, origin)
    return parsed.origin === origin && parsed.pathname.startsWith('/api/stream')
  } catch {
    return false
  }
}

/** HLS from our `/api/stream`, not casting, opted in, no data saver. */
export const canContribute = (c: ContributeConditions): boolean =>
  !c.isCasting &&
  c.optedIn &&
  !c.saveData &&
  isStreamHls(c.target.url, c.target.format, c.origin)
