/**
 * React-facing state of the cast session and the enhancer hook-up.
 *
 * @module domains/player/cast/state/util
 */
import { useStore } from 'zustand'
import type { StoreApi } from 'zustand/vanilla'
import { castLabel, getCastPhase, isCasting } from '@player/cast/availability'
import { castController } from '@player/cast/controller'
import type { CastPhase, CastState } from '@player/cast/types'

/** What the enhancer needs from the pipeline. */
export interface SuspendableEnhancer {
  suspend(suspended: boolean): void
}

/**
 * Keeps the enhancement pipeline off while a TV plays the media.
 *
 * @param store - Cast state store
 * @param enhancer - The video enhancer to suspend
 * @returns Cleanup
 */
export const bindEnhancerSuspend = (
  store: StoreApi<CastState>,
  enhancer: SuspendableEnhancer
): (() => void) => {
  enhancer.suspend(isCasting(store.getState()))
  return store.subscribe((state, previous) => {
    const next = isCasting(state)
    if (next !== isCasting(previous)) enhancer.suspend(next)
  })
}

/** Phase of the cast button. */
export const useCastPhase = (): CastPhase =>
  useStore(castController.store, getCastPhase)

/** "Playing on <device>" while casting, `undefined` otherwise. */
export const useCastLabel = (): string | undefined =>
  useStore(castController.store, castLabel)

/** `true` while a TV plays the media. */
export const useIsCasting = (): boolean =>
  useStore(castController.store, isCasting)

/** `true` while the TV runs the AniDev receiver, which draws its own screen. */
export const useHasTvScreen = (): boolean =>
  useStore(
    castController.store,
    (state) =>
      isCasting(state) &&
      state.session?.backend === 'google' &&
      Boolean(import.meta.env?.PUBLIC_CAST_APP_ID)
  )

/** Name of the TV, when the backend reports one. */
export const useCastDevice = (): string | undefined =>
  useStore(castController.store, (state) => state.session?.device)
