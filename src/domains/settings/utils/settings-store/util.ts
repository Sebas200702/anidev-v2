/**
 * Reads and writes one setting in the browser.
 *
 * @module domains/settings/utils/settings-store/util
 * @remarks
 * A path is `<group>.<key>[.<key>…]`, such as `player.video.resume`. Values
 * are stored as they are: whoever reads a group validates it.
 */
import { SETTINGS_KEYS, type SettingsGroup } from '@settings/constants'

type Json = Record<string, unknown>

/** The lyrics tell old values apart by this number. */
const STAMPS: Partial<Record<SettingsGroup, Json>> = { lyrics: { version: 2 } }

export const isRecord = (value: unknown): value is Json =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const splitPath = (path: string): [SettingsGroup, string[]] => {
  const [group = '', ...keys] = path.split('.')
  return [group as SettingsGroup, keys]
}

/** Everything stored for a group; `{}` when missing, blocked or broken. */
export const readGroup = (group: SettingsGroup): Json => {
  try {
    const value: unknown = JSON.parse(
      localStorage.getItem(SETTINGS_KEYS[group]) ?? '{}'
    )
    return isRecord(value) ? value : {}
  } catch {
    return {}
  }
}

/** The stored value, or `undefined` when it was never chosen. */
export const readSetting = (path: string): unknown => {
  const [group, keys] = splitPath(path)
  return keys.reduce<unknown>(
    (value, key) => (isRecord(value) ? value[key] : undefined),
    readGroup(group)
  )
}

const setIn = (
  target: Json,
  [key, ...rest]: string[],
  value: unknown
): Json => {
  if (key === undefined) return target
  const { [key]: current, ...others } = target
  if (rest.length > 0) {
    return {
      ...others,
      [key]: setIn(isRecord(current) ? current : {}, rest, value),
    }
  }
  return value === undefined ? others : { ...others, [key]: value }
}

/**
 * Stores a value, or forgets it with `undefined`, and tells whoever reads
 * that group on this page (other tabs get the same event from the browser).
 */
export const writeSetting = (path: string, value: unknown): void => {
  const [group, keys] = splitPath(path)
  const key = SETTINGS_KEYS[group]
  const next = { ...setIn(readGroup(group), keys, value), ...STAMPS[group] }
  try {
    localStorage.setItem(key, JSON.stringify(next))
  } catch {
    // Blocked or full storage: the choice lasts until the page closes.
  }
  window.dispatchEvent(new StorageEvent('storage', { key }))
}

/**
 * Whether a stored value is the one an option stands for. An object option
 * only compares its own keys, so it can stand for part of a larger value.
 */
export const isSameSetting = (option: unknown, stored: unknown): boolean =>
  isRecord(option) && isRecord(stored)
    ? Object.entries(option).every(([key, value]) =>
        isSameSetting(value, stored[key])
      )
    : JSON.stringify(option) === JSON.stringify(stored)
