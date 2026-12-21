/**
 * View controls of the reader session: fit, zoom, chrome, menus and visuals.
 *
 * @module domains/player/services/manga-session/view-controls
 * @remarks
 * These only touch the session store (and persist preferences through
 * `savePreference`); none of them reach the engine.
 */
import type { SessionStore } from './store'
import type { MangaSessionControls } from './session-types'
import type { MangaSessionState } from './types'

type ViewControlKeys =
  | 'setFit'
  | 'setZoom'
  | 'setAnimation'
  | 'setVisual'
  | 'setMenu'
  | 'toggleChrome'
  | 'setImmersive'
  | 'toggleTray'

/** Builds the store-only controls of a session. */
export const createViewControls = (
  store: SessionStore,
  savePreference: (change: Partial<MangaSessionState>) => void
): Pick<MangaSessionControls, ViewControlKeys> => ({
  setFit: (fit) => savePreference({ fit, zoom: 1 }),
  setZoom: (zoom) => store.setState({ zoom }),
  setAnimation: (animation) => savePreference({ animation }),
  setVisual: (change) =>
    savePreference({ visual: { ...store.getState().visual, ...change } }),
  setMenu: (menu) => store.setState({ menu, languageNotice: null }),
  toggleChrome: () =>
    store.setState((s) => ({ isChromeVisible: !s.isChromeVisible })),
  setImmersive: (isImmersive) =>
    store.setState({ isImmersive, isChromeVisible: false, menu: null }),
  toggleTray: () => store.setState((s) => ({ isTrayOpen: !s.isTrayOpen })),
})
