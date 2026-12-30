/**
 * Runtime state of the image enhancement: device check, activity and notices.
 *
 * @module domains/player/services/enhance/runtime
 * @remarks
 * Settings live in the player prefs; this store only holds what the page
 * learns while running. The device check is lazy: nothing touches the GPU
 * until the menu or the panel opens, or the viewer turns a filter on.
 */
import {
  applyRemotePlayback,
  detectCapabilities,
  type CapabilityEnv,
  type FilterCapabilities,
  probeEnvironment,
} from '@player/filters'
import { useMemo } from 'react'
import { useStore } from 'zustand'
import { createStore } from 'zustand/vanilla'
import type { EnhanceStats } from './stats'
import { createIdleStillStatus, type StillStatus } from './still-status'

/** Notice shown over the media. */
export type EnhanceNotice = 'slow' | 'auto-disabled' | 'failed' | null

/** State shared by the bars, the panel and the overlays. */
export interface EnhanceRuntime {
  /** `null` until the device was checked. */
  caps: FilterCapabilities | null
  /** The canvas is on screen instead of the plain video. */
  isActive: boolean
  /** The video plays on another screen; filters are paused. */
  isRemote: boolean
  /** Filters wait for the charger (the "On battery" preference). */
  isBatteryPaused: boolean
  /** Live figures; `null` unless the performance overlay is on. */
  stats: EnhanceStats | null
  notice: EnhanceNotice
  /** Manga page enhancement: pending pages and fallback notice. */
  still: StillStatus
}

/** Initial state. */
export const createIdleRuntime = (): EnhanceRuntime => ({
  caps: null,
  isActive: false,
  isRemote: false,
  isBatteryPaused: false,
  stats: null,
  notice: null,
  still: createIdleStillStatus(),
})

/** Singleton runtime store. */
export const enhanceStore = createStore<EnhanceRuntime>()(createIdleRuntime)

/** Merges a change into the runtime state. */
export const patchEnhance = (change: Partial<EnhanceRuntime>): void =>
  enhanceStore.setState(change)

/** Subscribes a component to a slice of the runtime state. */
export const useEnhanceRuntime = <T>(
  selector: (state: EnhanceRuntime) => T
): T => useStore(enhanceStore, selector)

/**
 * Capabilities with Remote Playback applied, `null` before the check.
 *
 * @remarks
 * `applyRemotePlayback` builds a new object while casting, so it must not run
 * inside the store selector: a selector that returns a new reference on every
 * call never settles and React stops it with "Maximum update depth exceeded"
 * (#185). The raw slices are selected and the result is memoized.
 */
export const useEnhanceCaps = (): FilterCapabilities | null => {
  const caps = useEnhanceRuntime((state) => state.caps)
  const isRemote = useEnhanceRuntime((state) => state.isRemote)
  return useMemo(
    () => (caps ? applyRemotePlayback(caps, isRemote) : null),
    [caps, isRemote]
  )
}

let pending: Promise<FilterCapabilities> | null = null

/**
 * Checks the device once and keeps the answer.
 *
 * @param force - Checks again ("Volver a comprobar").
 * @param probe - Environment probe, replaced in tests.
 */
export const loadCapabilities = (
  force = false,
  probe: () => Promise<CapabilityEnv> = probeEnvironment
): Promise<FilterCapabilities> => {
  if (!pending || force) {
    pending = probe().then((env) => {
      const caps = detectCapabilities(env)
      patchEnhance({ caps })
      return caps
    })
  }
  return pending
}
