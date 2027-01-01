/**
 * What the viewer chose under "TV screen". It changes the TV only, so it is
 * kept apart from the player preferences.
 *
 * @module domains/player/cast/tv-ui/store
 */
import { useStore } from 'zustand'
import { createStore } from 'zustand/vanilla'
import { DEFAULT_TV_UI, type TvUi } from '@player/cast/protocol'
import { tvUiSchema } from '@player/cast/protocol/schema'

export const TV_UI_STORAGE_KEY = 'anidev:player:tv-screen'

export type TvUiPrefs = Pick<
  TvUi,
  'episodeTitle' | 'progressBar' | 'clock' | 'upNext' | 'skipTicket'
> & {
  /** `undefined` follows the accent of the app. */
  accent?: string
}

const storedSchema = tvUiSchema.pick({
  accent: true,
  episodeTitle: true,
  progressBar: true,
  clock: true,
  upNext: true,
  skipTicket: true,
})

const DEFAULTS: TvUiPrefs = { ...DEFAULT_TV_UI, accent: undefined }

/** Storage may be missing (SSR) or blocked: the defaults then apply. */
const read = (storage: () => Storage): TvUiPrefs => {
  try {
    const raw = JSON.parse(storage().getItem(TV_UI_STORAGE_KEY) ?? '{}')
    const stored = storedSchema.partial().safeParse(raw)
    return stored.success ? { ...DEFAULTS, ...stored.data } : DEFAULTS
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
