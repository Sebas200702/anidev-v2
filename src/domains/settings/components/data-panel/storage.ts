/**
 * What the data panel changes in the browser, and how to put it back.
 *
 * @module domains/settings/components/data-panel/storage
 */
import {
  SETTINGS_GROUPS,
  SETTINGS_KEYS,
  type SettingsGroup,
} from '@settings/constants'
import { MAX_SETTINGS_BYTES } from '@shared/schemas/constants'
import { isRecord } from '@settings/utils/settings-store'
import { removeStored } from '@settings/utils/stored-keys'
import { defaultsOf } from './defaults'
import { mergeBack, parse } from './merge-back'

/** Language chosen in one anime or one manga. */
const TITLE_PREFIXES = [
  'anidev:player:episode-language:',
  'anidev:manga:language:',
]

export type Imported = [SettingsGroup, Record<string, unknown>][]
export type Stored = [key: string, value: string | null][]

export const tellGroups = () => {
  for (const key of Object.values(SETTINGS_KEYS)) {
    window.dispatchEvent(new StorageEvent('storage', { key }))
  }
  window.applySettings?.()
}

/** The known groups of a preferences file; empty when it is not one. */
export const readFile = async (file: File): Promise<Imported> => {
  if (file.size > MAX_SETTINGS_BYTES) return []
  try {
    const settings: unknown = JSON.parse(await file.text())
    if (!isRecord(settings)) return []
    return SETTINGS_GROUPS.flatMap((group): Imported => {
      const value = settings[group]
      return isRecord(value) ? [[group, value]] : []
    })
  } catch {
    return []
  }
}

const takeStored = (keys: readonly string[]): Stored =>
  keys.map((key) => [key, localStorage.getItem(key)])

/**
 * Puts back groups, keeping what was edited after the change; an empty one is
 * stored so the account learns of it.
 */
const restoreGroups = (before: Stored, left: Stored) => {
  for (const [index, [key, value]] of before.entries()) {
    const current = localStorage.getItem(key)
    const merged = mergeBack(
      parse(current),
      parse(value),
      parse(left[index]?.[1] ?? null),
      defaultsOf(key)
    )
    localStorage.setItem(key, JSON.stringify(merged ?? {}))
  }
  tellGroups()
}

/** @returns The way back */
export const writeGroups = (groups: Imported): (() => void) => {
  const keys = groups.map(([group]) => SETTINGS_KEYS[group])
  const before = takeStored(keys)
  for (const [group, value] of groups) {
    localStorage.setItem(SETTINGS_KEYS[group], JSON.stringify(value))
  }
  tellGroups()
  // Read after telling: whoever reads a group may store it back in full.
  const left = takeStored(keys)
  return () => restoreGroups(before, left)
}

/** @returns The way back */
export const resetGroups = (): (() => void) =>
  writeGroups(SETTINGS_GROUPS.map((group) => [group, {}]))

/** @returns The way back */
export const resetTitles = (): (() => void) => {
  const isTitle = (key: string) =>
    TITLE_PREFIXES.some((prefix) => key.startsWith(prefix))
  const before = takeStored(Object.keys(localStorage).filter(isTitle))
  removeStored(isTitle)
  return () => {
    for (const [key, value] of before) {
      // A language chosen again since the reset stays.
      if (value !== null && localStorage.getItem(key) === null) {
        localStorage.setItem(key, value)
      }
    }
  }
}
