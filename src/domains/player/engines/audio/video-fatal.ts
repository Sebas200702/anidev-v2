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
import type { LoudnessTracker } from '@player/engines/audio-chain/loudness-tracker'
import { loadSource } from './load-source'
import { setElementRate } from './rate'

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
  setElementRate(audio, deps.getRate())
  await loadSource(audio, getItemUrl(item, 'audio'), signal, position)
  audio.currentTime = position
  changes.fallBackToAudio()
  elements.activate(audio)
  deps.loudness.attach(audio)
  unloadElement(video)
  // The playing source changed: a cast session reloads on this event.
  deps.hub.emit({ type: 'switching', isSwitching: false })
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
  /** What the viewer wants once the audio is ready; set while it loads. */
  let intent: boolean | undefined
  let done: Promise<void> = Promise.resolve()

  const go = async (item: MusicItem, video: HTMLMediaElement) => {
    const { elements, changes, hub } = deps
    const mine = new AbortController()
    run = mine
    const signal = AbortSignal.any([mine.signal, deps.signal])
    intent = !video.paused
    elements.isFrozen = true
    hub.cancelRecovery()
    video.pause()
    changes.setBuffering(true)
    let isDone = false
    try {
      await moveToAudio(deps, item, video, video.currentTime, signal)
      const wantsPlay = intent
      intent = undefined
      if (wantsPlay) await deps.play()
      isDone = true
    } catch {
      failIfLive(hub, signal)
    } finally {
      intent = undefined
      if (run === mine) {
        elements.isFrozen = false
        changes.setBuffering(false)
        if (!signal.aborted) hub.emit({ type: 'statuschange' })
      }
    }
    // Last, so a change queued behind the fallback starts after the notice.
    if (isDone)
      await changes.reportFailure(signal, 'video', getItemUrl(item, 'video'))
    if (run === mine) run = undefined
  }

  return {
    /** Drops a fallback in flight (a new track loads). */
    cancel() {
      if (!run) return
      run.abort()
      run = undefined
      intent = undefined
      deps.elements.isFrozen = false
    },
    /** `true` from the fatal error until the audio is ready or dropped. */
    isRunning: () => run !== undefined,
    /** While the audio loads, play/pause only record what the viewer wants. */
    isCapturing: () => intent !== undefined,
    setIntent(isPlaying: boolean) {
      intent = isPlaying
    },
    /** Settles when the fallback in flight (if any) has finished. */
    whenDone: () => done,
    /** Moves the playing video to the audio; no-op unless it is active. */
    start(): Promise<void> {
      const playing = findPlayingVideo(deps)
      if (!playing || run) return done
      done = go(playing.item, playing.video)
      return done
    },
  }
}
