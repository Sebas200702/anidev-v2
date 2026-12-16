/**
 * State of the sleep timer.
 *
 * @module domains/player/services/music-extras/store
 * @remarks
 * The coordinator writes it (see `coordinator/extras.ts`); the tickets, the
 * active chips read it. Nothing is persisted: a timer never outlives the
 * page.
 */
import type { SleepMode, SleepStatus } from '@player/utils/sleep-timer'
import { useStore } from 'zustand'
import { createStore } from 'zustand/vanilla'

/** Sleep timer state. */
export interface MusicExtras {
  sleep?: SleepMode
  /** Derived countdown, refreshed while a timed sleep runs. */
  sleepStatus?: SleepStatus
}

/** Singleton store. */
export const musicExtrasStore = createStore<MusicExtras>()(() => ({}))

/** Merges a change. */
export const patchMusicExtras = (change: Partial<MusicExtras>): void =>
  musicExtrasStore.setState(change)

/** Subscribes a component to a slice of the extras. */
export const useMusicExtras = <T>(selector: (state: MusicExtras) => T): T =>
  useStore(musicExtrasStore, selector)
