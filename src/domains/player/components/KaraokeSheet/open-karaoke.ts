/**
 * Open state of the mobile karaoke sheet.
 *
 * @module domains/player/components/KaraokeSheet/open-karaoke
 * @remarks
 * Browser fullscreen is not dependable on phones (it does not exist for a
 * single element on iOS), so below `md` the dock's fullscreen button opens
 * this sheet instead.
 */
import { useStore } from 'zustand'
import { createStore } from 'zustand/vanilla'

const MOBILE_QUERY = '(max-width: 47.99rem)'

const karaokeStore = createStore<{ isOpen: boolean }>()(() => ({
  isOpen: false,
}))

/** `true` on a viewport narrower than `md`. */
export const isMobileViewport = (): boolean =>
  typeof window !== 'undefined' && window.matchMedia(MOBILE_QUERY).matches

/** Opens the sheet. */
export const openKaraoke = (): void => karaokeStore.setState({ isOpen: true })

/** Closes the sheet. */
export const closeKaraoke = (): void => karaokeStore.setState({ isOpen: false })

/** Subscribes a component to the open flag. */
export const useIsKaraokeOpen = (): boolean =>
  useStore(karaokeStore, (state) => state.isOpen)
