/**
 * Whether this viewer/source may contribute at all.
 *
 * @module domains/player/scene-contribute/conditions
 */
import type { ContributeDevice, ContributeTarget } from './types'

/** localStorage key of the opt-out ("Help improve image search"). */
export const CONTRIBUTE_PREF_KEY = 'anidev:image-search-contribute'

/** Everything `canContribute` looks at. */
export interface ContributeConditions {
  target: Pick<ContributeTarget, 'url' | 'format'>
  isCasting: boolean
  optedIn: boolean
  saveData: boolean
  origin: string
}

/** Opt-in preference, default on; only an explicit `'0'`/`'false'` turns it off. */
export const readOptedIn = (storage?: Pick<Storage, 'getItem'>): boolean => {
  try {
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
