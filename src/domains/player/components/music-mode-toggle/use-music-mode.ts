/**
 * Audio/video mode of the current song, for the toggle outside the settings.
 *
 * @module domains/player/components/music-mode-toggle/use-music-mode
 * @remarks
 * Reads the same session the settings aside reads and calls the same
 * `musicControls.setMode`. While a switch loads it shows the pending mode, and
 * a click during it asks for the opposite one (the engine keeps the last
 * intent).
 */
import { warmMusicFile } from '@player/engines/audio/preloader'
import {
  type MusicSession,
  musicControls,
  musicSessionStore,
  useMusicSession,
} from '@player/engines/audio/session'
import { buildMusicSourceUrl } from '@player/utils/music-source'

/** Session fields the toggle depends on. */
export type ModeSource = Pick<
  MusicSession,
  'mode' | 'pendingMode' | 'hasVideo' | 'isSwitching'
>

/** What the toggle shows and the mode a click asks for. */
export interface ModeToggleState {
  /** The video is the shown (or loading) mode. */
  isVideo: boolean
  hasVideo: boolean
  isSwitching: boolean
  /** Video is unavailable and audio is what plays. */
  isDisabled: boolean
  next: 'audio' | 'video'
}

/** Derives the toggle state from the session. */
export const getModeToggle = (session: ModeSource): ModeToggleState => {
  const isVideo = (session.pendingMode ?? session.mode) === 'video'
  return {
    isVideo,
    hasVideo: session.hasVideo,
    isSwitching: session.isSwitching,
    isDisabled: !session.hasVideo && !isVideo,
    next: isVideo ? 'audio' : 'video',
  }
}

let warmedUrl: string | undefined

/** Gets the video of the song ready, once, while a click on it is likely. */
const warmVideo = () => {
  const { musicId, mode, hasVideo, version } = musicSessionStore.getState()
  if (musicId === undefined || mode === 'video' || !hasVideo) return
  const url = buildMusicSourceUrl({ musicId, mode: 'video', version })
  if (url === warmedUrl) return
  warmedUrl = url
  void warmMusicFile(url)
}

/** Toggle state plus the click handler. */
export const useMusicMode = () => {
  const mode = useMusicSession((state) => state.mode)
  const pendingMode = useMusicSession((state) => state.pendingMode)
  const hasVideo = useMusicSession((state) => state.hasVideo)
  const isSwitching = useMusicSession((state) => state.isSwitching)
  const state = getModeToggle({ mode, pendingMode, hasVideo, isSwitching })
  return {
    ...state,
    onToggle: () => void musicControls.setMode(state.next),
    onIntent: warmVideo,
  }
}
