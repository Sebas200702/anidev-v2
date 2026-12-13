/**
 * Active-cue watcher: feeds the DOM subtitle overlay (E11).
 *
 * @module domains/player/engines/episode/captions/watcher
 * @remarks
 * The chosen subtitle track runs in `hidden` mode: the browser still loads it
 * and fires `cuechange`, but draws nothing, so our overlay is the only
 * renderer and looks the same docked, in the mini-player and fullscreen.
 */
import { repairMojibake } from '@utils/text-encoding'
import type { CueLike } from '@player/utils/subtitle-cues'

/** The part of a `TextTrack` the watcher reads. */
interface TrackLike extends EventTarget {
  kind: string
  mode: string
  activeCues?: ArrayLike<unknown> | null
}

/** Watches the video's subtitle tracks. */
export interface CueWatcher {
  /** (Re)binds to the current tracks; call after the tracks changed. */
  watch(): void
  dispose(): void
}

/** ASS override blocks (`{\\an8}`) some sources leave inside WebVTT text. */
const ASS_OVERRIDE = /\{\\[^}]*\}/g

const asCue = (value: unknown): CueLike => {
  const cue = value as Partial<CueLike>
  return {
    text: repairMojibake(String(cue.text ?? '').replace(ASS_OVERRIDE, '')),
    line: cue.line ?? 'auto',
    snapToLines: cue.snapToLines ?? true,
    position: cue.position ?? 'auto',
    size: cue.size ?? 100,
    align: cue.align ?? 'center',
  }
}

const isSubtitle = (track: TrackLike) =>
  track.kind === 'subtitles' || track.kind === 'captions'

/**
 * @param video - The engine's element
 * @param emit - Receives the cues active right now (empty when none)
 */
export const createCueWatcher = (
  video: HTMLVideoElement,
  emit: (cues: CueLike[]) => void
): CueWatcher => {
  let bound: TrackLike[] = []
  const publish = () => {
    const cues = bound
      .filter((track) => isSubtitle(track) && track.mode === 'hidden')
      .flatMap((track) => Array.from(track.activeCues ?? []))
    emit(cues.map(asCue))
  }
  const unbind = () => {
    for (const track of bound) track.removeEventListener('cuechange', publish)
    bound = []
  }
  return {
    watch() {
      unbind()
      bound = Array.from(
        (video.textTracks ?? []) as unknown as ArrayLike<TrackLike>
      )
      for (const track of bound) track.addEventListener('cuechange', publish)
      publish()
    },
    dispose() {
      unbind()
    },
  }
}
