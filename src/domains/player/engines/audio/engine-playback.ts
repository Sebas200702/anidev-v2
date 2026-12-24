/**
 * Play, pause and seek of the music engine.
 *
 * @module domains/player/engines/audio/engine-playback
 * @remarks While a mode switch loads, the audible element stays silent: the
 * commands only record what the viewer wants, and the switch applies it.
 */
import type { MusicChanges } from './changes-types'
import type { MusicElements } from './elements'
import type { AudioGraph } from './graph'
import type { LoudnessTracker } from '@player/engines/audio-chain/loudness-tracker'

/** Parts of the engine the commands act on. */
export interface PlaybackDeps {
  elements: MusicElements
  graph: AudioGraph
  loudness: LoudnessTracker
  changes: MusicChanges
  getVolume: () => number
  /** The video fallback: while it loads the audio, commands only record. */
  getFallback?: () => {
    isCapturing(): boolean
    setIntent(isPlaying: boolean): void
  }
}

/** The transport commands of one engine. */
export const createPlaybackCommands = ({
  elements,
  graph,
  loudness,
  changes,
  getVolume,
  getFallback,
}: PlaybackDeps) => ({
  async play() {
    if (changes.isSwitching()) return changes.setWantsPlay(true)
    if (getFallback?.().isCapturing()) return getFallback().setIntent(true)
    const active = elements.getActive()
    await graph.connect(active)
    graph.setGain(getVolume())
    await active.play()
    loudness.attach(active)
  },
  pause() {
    changes.setWantsPlay(false)
    if (getFallback?.().isCapturing()) return getFallback().setIntent(false)
    elements.getActive().pause()
  },
  seek(seconds: number) {
    elements.getActive().currentTime = seconds
  },
})
