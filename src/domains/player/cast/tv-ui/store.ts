/**
 * What the viewer chose under "TV screen". It changes the TV only, so it is
 * kept apart from the player preferences.
 *
 * @module domains/player/cast/tv-ui/store
 */
import { useStore } from 'zustand'
import { createStore } from 'zustand/vanilla'
import { DEFAULT_TV_UI, type TvUi } from '@player/cast/protocol'

export const TV_UI_STORAGE_KEY = 'anidev:player:tv-screen'

export type TvUiPrefs = Pick<
  TvUi,
  | 'episodeTitle'
  | 'progressBar'
  | 'clock'
  | 'upNext'
  | 'skipTicket'
  | 'thumbnails'
  | 'twoPages'
> & {
  /** `undefined` follows the accent of the app. */
  accent?: string
}

const DEFAULTS: TvUiPrefs = { ...DEFAULT_TV_UI, accent: undefined }

const SWITCHES = [
  'episodeTitle',
  'progressBar',
  'clock',
  'upNext',
  'skipTicket',
  'thumbnails',
  'twoPages',
] as const

/** Whether everything known in a stored value has its type. */
const isStored = (raw: Record<string, unknown>): boolean =>
  SWITCHES.every((name) =>
    ['boolean', 'undefined'].includes(typeof raw[name])
  ) &&
  (raw.accent === undefined ||
    (typeof raw.accent === 'string' && /^#[0-9a-f]{6}$/i.test(raw.accent)))

/** Storage may be missing (SSR) or blocked: the defaults then apply. */
const read = (storage: () => Storage): TvUiPrefs => {
  try {
    const raw = JSON.parse(storage().getItem(TV_UI_STORAGE_KEY) ?? '{}')
    if (!isStored(raw)) return DEFAULTS
    const known = [...SWITCHES, 'accent'].filter(
      (name) => raw[name] !== undefined
    )
    return {
      ...DEFAULTS,
      ...Object.fromEntries(known.map((name) => [name, raw[name]])),
    }
  } catch {
    return DEFAULTS
  }
}

export const createTvUiStore = (storage: () => Storage) => {
  const store = createStore<TvUiPrefs>()(() => read(storage))
  store.subscribe((state) => {
    try {
      storage().setItem(TV_UI_STORAGE_KEY, JSON.stringify(state))
    } catch {
      // The choice then lasts until the page closes.
    }
  })
  return store
}

export const tvUiStore = createTvUiStore(() => window.localStorage)

export const setTvUi = (change: Partial<TvUiPrefs>): void =>
  tvUiStore.setState(change)

export const useTvUi = (): TvUiPrefs => useStore(tvUiStore)
