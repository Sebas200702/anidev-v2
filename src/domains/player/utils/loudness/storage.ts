/**
 * Levels measured in earlier plays, kept on this device.
 *
 * @module domains/player/utils/loudness/storage
 * @remarks
 * One entry holds every level (`{ 'music:7': [-16, 225] }`), newest last; the
 * oldest are dropped. Storage failures are ignored: it is measured again.
 */
import { LEVELS_KEY, MAX_STORED_LEVELS } from './constants'
import type { Level, LevelStorage } from './types'

/** `localStorage`, or `undefined` when the browser blocks it. */
export const getLevelStorage = (): LevelStorage | undefined => {
  try {
    return globalThis.localStorage
  } catch {
    return undefined
  }
}

const readAll = (
  storage: Pick<LevelStorage, 'getItem'> | undefined
): Record<string, unknown> => {
  try {
    const parsed: unknown = JSON.parse(storage?.getItem(LEVELS_KEY) ?? '{}')
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {}
  } catch {
    return {}
  }
}

/** Stored level of `key`, `undefined` when never measured or unreadable. */
export const readLevel = (
  storage: Pick<LevelStorage, 'getItem'> | undefined,
  key: string
): Level | undefined => {
  const entry = readAll(storage)[key]
  if (!Array.isArray(entry)) return undefined
  const [lufs, blocks] = entry as unknown[]
  const isValid =
    Number.isFinite(lufs) && Number.isFinite(blocks) && Number(blocks) > 0
  return isValid ? { lufs: Number(lufs), blocks: Number(blocks) } : undefined
}

/** Remembers the level of `key` as the newest one. */
export const writeLevel = (
  storage: LevelStorage | undefined,
  key: string,
  { lufs, blocks }: Level
): void => {
  const { [key]: _previous, ...others } = readAll(storage)
  const entries = Object.entries(others).slice(1 - MAX_STORED_LEVELS)
  entries.push([key, [Math.round(lufs * 100) / 100, blocks]])
  try {
    storage?.setItem(LEVELS_KEY, JSON.stringify(Object.fromEntries(entries)))
  } catch {
    // Private mode or full storage.
  }
}
