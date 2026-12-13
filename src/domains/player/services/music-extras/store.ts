/**
 * State of the sleep timer and the A-B loop.
 *
 * @module domains/player/services/music-extras/store
 * @remarks
 * The coordinator writes it (see `coordinator/extras.ts`); the tickets, the
 * active chips and the timeline markers read it. Nothing is persisted: a
 * timer or a loop never outlives the page.
 */
import type { AbLoop } from '@player/utils/ab-loop'
import type { SleepMode, SleepStatus } from '@player/utils/sleep-timer'
import { useStore } from 'zustand'
import { createStore } from 'zustand/vanilla'

/** Sleep timer and loop state. */
export interface MusicExtras {
  sleep?: SleepMode
  /** Derived countdown, refreshed while a timed sleep runs. */
  sleepStatus?: SleepStatus
  loop: AbLoop
}

/** Singleton store. */
export const musicExtrasStore = createStore<MusicExtras>()(() => ({
  loop: {},
}))

/** Merges a change. */
export const patchMusicExtras = (change: Partial<MusicExtras>): void =>
  musicExtrasStore.setState(change)

/** Subscribes a component to a slice of the extras. */
export const useMusicExtras = <T>(selector: (state: MusicExtras) => T): T =>
  useStore(musicExtrasStore, selector)
