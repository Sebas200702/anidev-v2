/**
 * Measures what plays and keeps its normalisation gain.
 *
 * @module domains/player/engines/audio-chain/loudness-tracker
 * @remarks
 * `begin` names what loads and applies the gain of its known level (measured
 * in an earlier play, or the usual one of its kind). `attach` samples the
 * element that plays: every 400 ms the level is refined and the gain moves
 * towards it, too slowly to be heard. The level is saved every 10 s and when
 * the measure stops.
 */
import {
  createLoudnessMeter,
  getNormalizationDb,
  LOUDNESS_PROFILES,
  MAX_STEP_DB,
  MEASURE_INTERVAL_MS,
  readLevel,
  SAVE_EVERY_BLOCKS,
  writeLevel,
  type LevelStorage,
  type LoudnessMeter,
  type NormalizedKind,
} from '@player/utils/loudness'
import { dbToGain } from './gain'

/** Seconds a new gain takes when nothing (or something else) was playing. */
const JUMP_SECONDS = 0.05

/** Differences under this, in dB, are not worth a change. */
const MIN_CHANGE_DB = 0.05

/** Dependencies of {@link createLoudnessTracker}. */
export interface LoudnessTrackerDeps {
  kind: NormalizedKind
  /** K-weighted power of what `element` plays now, once it can be read. */
  readPower(element: HTMLMediaElement): number | undefined
  setGain(value: number, seconds: number): void
  /** The "Volume normalizer" preference. */
  isEnabled(): boolean
  storage?: LevelStorage
}

/** Handle over the tracker. */
export interface LoudnessTracker {
  /** Starts the song or anime `id`. */
  begin(id: number): void
  /** Samples `element`, the one that plays. */
  attach(element: HTMLMediaElement): void
  /** Applies the preference after it changed. */
  refresh(): void
  /** Stops sampling. */
  stop(): void
}

/** Creates a tracker for one kind of audio. */
export const createLoudnessTracker = ({
  kind,
  readPower,
  setGain,
  isEnabled,
  storage,
}: LoudnessTrackerDeps): LoudnessTracker => {
  const profile = LOUDNESS_PROFILES[kind]
  let timer: ReturnType<typeof setInterval> | undefined
  let meter: LoudnessMeter | undefined
  let key = ''
  /** Blocks measured before this play. */
  let known = 0
  let saved = 0
  let gainDb = 0
  let wasEnabled = false

  const apply = (db: number, seconds: number) => {
    gainDb = db
    setGain(dbToGain(db), seconds)
  }
  const wantedDb = () =>
    meter && isEnabled() ? getNormalizationDb(meter.getLufs()) : 0
  const refresh = () => {
    wasEnabled = isEnabled()
    apply(wantedDb(), JUMP_SECONDS)
  }

  const save = () => {
    const blocks = meter?.getBlocks() ?? 0
    if (!meter || blocks - saved < SAVE_EVERY_BLOCKS) return
    saved = blocks
    writeLevel(storage, key, { lufs: meter.getLufs(), blocks: known + blocks })
  }
  const stop = () => {
    clearInterval(timer)
    timer = undefined
    save()
  }
  const isSettled = () =>
    known + (meter?.getBlocks() ?? 0) >= (profile.settledAt ?? Infinity)

  const sample = (element: HTMLMediaElement) => {
    if (!meter || element.paused || element.muted) return
    if (isEnabled() !== wasEnabled) return refresh()
    const isMeasuring = isEnabled() && !isSettled()
    const power = isMeasuring ? readPower(element) : undefined
    if (power !== undefined) meter.add(power)
    const change = wantedDb() - gainDb
    const isOff = Math.abs(change) >= MIN_CHANGE_DB
    if (isOff) {
      const step = Math.max(-MAX_STEP_DB, Math.min(MAX_STEP_DB, change))
      apply(gainDb + step, MEASURE_INTERVAL_MS / 1000)
    }
    if (isMeasuring) save()
    else if (!isOff && isSettled()) stop()
  }

  return {
    begin(id) {
      stop()
      key = `${kind}:${id}`
      const stored = readLevel(storage, key)
      known = stored?.blocks ?? 0
      saved = 0
      meter = createLoudnessMeter(
        stored && stored.blocks >= SAVE_EVERY_BLOCKS
          ? {
              lufs: stored.lufs,
              blocks: Math.min(
                stored.blocks + profile.priorBlocks,
                profile.storedBlocks
              ),
            }
          : { lufs: profile.lufs, blocks: profile.priorBlocks }
      )
      refresh()
    },
    attach(element) {
      stop()
      if (meter) timer = setInterval(() => sample(element), MEASURE_INTERVAL_MS)
    },
    refresh,
    stop,
  }
}
