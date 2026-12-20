/**
 * Hands a track to its audio when its video gives up while playing.
 *
 * @module domains/player/engines/audio/video-fatal
 * @remarks
 * Loading or switching handle their own video failures; this covers the
 * video that dies mid-playback (network gone, upstream dead). The audio loads
 * at the position the video reached and plays if the viewer was playing. The
 * stored mode stays Video, so the next track tries its video again.
 */
import type { MusicItem } from '@player/types'
import type { MusicChanges } from './changes-types'
import type { MusicElements } from './elements'
import type { EventHub } from './events'
import { getItemUrl, unloadElement } from './helpers'
import type { LoudnessTracker } from './loudness-tracker'
import { loadSource } from './load-source'

/** What the fallback needs from the engine. */
export interface VideoFallbackDeps {
  elements: MusicElements
  changes: MusicChanges
  hub: EventHub
  loudness: LoudnessTracker
  /** Aborts when the engine is destroyed. */
  signal: AbortSignal
  getItem: () => MusicItem | undefined
  getRate: () => number
  /** `true` while a load or a change owns the elements. */
  isBusy: () => boolean
  /** Plays the active element (the engine's own `play`). */
  play: () => Promise<void>
}

/** Loads the audio at `position` and makes it the active element. */
const moveToAudio = async (
  deps: VideoFallbackDeps,
  item: MusicItem,
  video: HTMLMediaElement,
  position: number,
  signal: AbortSignal
) => {
  const { elements, changes } = deps
  const audio = elements.audio
  audio.playbackRate = deps.getRate()
  await loadSource(audio, getItemUrl(item, 'audio'), signal, position)
  audio.currentTime = position
  changes.fallBackToAudio()
  elements.activate(audio)
  deps.loudness.attach(audio)
  unloadElement(video)
}

/** The item and video element, when the video is what plays and is idle. */
const findPlayingVideo = (deps: VideoFallbackDeps) => {
  const item = deps.getItem()
  const video = deps.elements.getVideo()
  if (!item || !video || deps.elements.getActive() !== video) return undefined
  return deps.isBusy() ? undefined : { item, video }
}

/** The audio failed too: nothing left to play, unless the run was dropped. */
const failIfLive = (hub: EventHub, signal: AbortSignal) => {
  if (!signal.aborted)
    hub.emit({ type: 'error', message: 'audio-error', fatal: true })
}

/** Creates the fallback of one engine. */
export const createVideoFallback = (deps: VideoFallbackDeps) => {
  let run: AbortController | undefined
  return {
    /** Drops a fallback in flight (a new track loads). */
    cancel() {
      if (!run) return
      run.abort()
      run = undefined
      deps.elements.isFrozen = false
    },
    /** Moves the playing video to the audio; no-op unless it is active. */
    async start(): Promise<void> {
      const { elements, changes, hub } = deps
      const playing = findPlayingVideo(deps)
      if (!playing || run) return
      const { item, video } = playing
      const mine = new AbortController()
      run = mine
      const signal = AbortSignal.any([mine.signal, deps.signal])
      const wasPlaying = !video.paused
      elements.isFrozen = true
      hub.cancelRecovery()
      video.pause()
      changes.setBuffering(true)
      try {
        await moveToAudio(deps, item, video, video.currentTime, signal)
        if (wasPlaying) await deps.play()
        void changes.reportFailure(signal, 'video', getItemUrl(item, 'video'))
      } catch {
        failIfLive(hub, signal)
      } finally {
        if (run === mine) {
          run = undefined
          elements.isFrozen = false
          changes.setBuffering(false)
          if (!signal.aborted) hub.emit({ type: 'statuschange' })
        }
      }
    },
  }
}
