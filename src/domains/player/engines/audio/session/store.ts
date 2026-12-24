/**
 * Music session state shared by the engine and the docked music surfaces.
 *
 * @module domains/player/engines/audio/session/store
 * @remarks
 * Holds what only a music track has: the audio/video mode, the versions and
 * video resolutions its sources offer, the NORMALIZAR preference and the
 * state of a switch in progress. The engine writes it; the dock bar and the
 * lyric view read it. Position, status and volume stay in the player store.
 */
import { useStore } from 'zustand'
import { createStore } from 'zustand/vanilla'
import { readPrefs } from '@player/services/persistence'

/** Why the last change was refused, for the surface to word. */
export type MusicNotice = 'no-video' | 'video-failed' | 'switch-failed'

/** State of the music track being played. */
export interface MusicSession {
  musicId?: number
  mode: 'audio' | 'video'
  /** Version number playing (`undefined` = the default one). */
  version?: number
  /** Video resolution playing (`undefined` = the default one). */
  resolution?: string
  /** What plays when the two above were not chosen. */
  defaultVersion?: number
  defaultResolution?: string
  versions: number[]
  /** Database id of each version, which keys its aligned lyrics cut. */
  versionIds: Record<number, number>
  resolutions: string[]
  /** `false` once the sources show the track has no video. */
  hasVideo: boolean
  /** Even out the level of tracks (measured on first play). */
  normalize: boolean
  isSwitching: boolean
  /** The audible element waits for data (first load, stall, seek). */
  isBuffering: boolean
  /** Mode being loaded: the tickets show it as picked while it loads. */
  pendingMode?: 'audio' | 'video'
  notice?: MusicNotice
}

/** Empty session used before the first load and between tracks. */
const createEmptyMusicSession = (): MusicSession => ({
  mode: 'audio',
  versions: [],
  versionIds: {},
  resolutions: [],
  hasVideo: true,
  normalize: readPrefs().audio.normalize,
  isSwitching: false,
  isBuffering: false,
})

/** Singleton session store. */
export const musicSessionStore = createStore<MusicSession>()(() =>
  createEmptyMusicSession()
)

/** Merges a change into the session. */
export const patchMusicSession = (change: Partial<MusicSession>): void =>
  musicSessionStore.setState(change)

/** Resets the track fields (new track), keeping the viewer's preferences. */
export const resetMusicSession = (): void =>
  musicSessionStore.setState(
    {
      ...createEmptyMusicSession(),
      normalize: musicSessionStore.getState().normalize,
    },
    true
  )

/** Subscribes a component to a slice of the music session. */
export const useMusicSession = <T>(selector: (state: MusicSession) => T): T =>
  useStore(musicSessionStore, selector)
