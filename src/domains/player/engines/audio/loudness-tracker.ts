/**
 * Measures a track once and applies its normalisation gain.
 *
 * @module domains/player/engines/audio/loudness-tracker
 * @remarks
 * `begin` runs when a track loads: it applies the stored gain, or arms the
 * measurement. `attach` starts sampling the element that plays (also after an
 * audio/video switch). Sampling only counts while the element plays and
 * skips silent blocks; once enough music was measured the gain is stored per
 * track and applied, and the timer stops.
 */
import {
  createRmsMeter,
  GATE_RMS,
  getNormalizationGain,
  MEASURE_INTERVAL_MS,
  MIN_MEASURED_SAMPLES,
  readStoredGain,
  writeStoredGain,
} from '@player/utils/loudness'
import type { GainStorage, RmsMeter } from '@player/utils/loudness'

/** What the tracker needs from the audio graph. */
export interface LoudnessGraph {
  readSamples(element: HTMLMediaElement): Float32Array | undefined
  setNormalization(value: number, seconds?: number): void
}

/** Dependencies of {@link createLoudnessTracker}. */
export interface LoudnessTrackerDeps {
  graph: LoudnessGraph
  storage?: GainStorage
}

/** Handle over the tracker. */
export interface LoudnessTracker {
  /** Starts a track; `isEnabled` is the NORMALIZAR preference. */
  begin(musicId: number, isEnabled: boolean): void
  /** Samples `element` (the one that is playing) while a measure is armed. */
  attach(element: HTMLMediaElement): void
  /** Stops sampling. */
  stop(): void
}

const getBlockRms = (block: Float32Array): number => {
  const meter = createRmsMeter()
  meter.add(block)
  return meter.getRms()
}

/** Creates the tracker over `graph` and `storage`. */
export const createLoudnessTracker = ({
  graph,
  storage,
}: LoudnessTrackerDeps): LoudnessTracker => {
  let timer: ReturnType<typeof setInterval> | undefined
  let meter: RmsMeter | undefined
  let musicId = 0

  const stop = () => {
    clearInterval(timer)
    timer = undefined
  }

  const sample = (element: HTMLMediaElement) => {
    if (!meter || element.paused) return
    const block = graph.readSamples(element)
    if (!block || getBlockRms(block) < GATE_RMS) return
    meter.add(block)
    if (meter.getSampleCount() < MIN_MEASURED_SAMPLES) return
    const gain = getNormalizationGain(meter.getRms())
    writeStoredGain(storage, musicId, gain)
    graph.setNormalization(gain)
    meter = undefined
    stop()
  }

  return {
    begin(id, isEnabled) {
      stop()
      meter = undefined
      musicId = id
      const stored = isEnabled ? readStoredGain(storage, id) : undefined
      if (!isEnabled || stored !== undefined) {
        graph.setNormalization(stored ?? 1)
        return
      }
      graph.setNormalization(1)
      meter = createRmsMeter()
    },
    attach(element) {
      stop()
      if (!meter) return
      timer = setInterval(() => sample(element), MEASURE_INTERVAL_MS)
    },
    stop,
  }
}
