/**
 * Mode, version and resolution changes of the music engine.
 *
 * @module domains/player/engines/audio/changes
 * @remarks Keeps the viewer's choices for the playing track, loads its options
 * from `/sources`, mirrors both into the session and runs each change through
 * `transferPlayback`. A failed change keeps playback as it was.
 */
import {
  buildMusicSourceUrl,
  getResolutionOptions,
} from '@player/utils/music-source'
import { VIDEO_LOAD_TIMEOUT_MS } from './constants'
import { undoFailedChange } from './change-recovery'
import { createLoadGuard, reportFailure } from './failure'
import { createPendingChange, isSameSelection } from './pending'
import type { MusicChanges, MusicChangesDeps } from './changes-types'
import {
  musicSessionStore,
  patchMusicSession,
  readMusicPrefs,
  writeMusicPrefs,
} from './session'
import { createSessionSink } from './session-sink'
import { createSourceRows } from './source-rows'
import { transferPlayback } from './transfer'
import type { MusicSelection } from './types'

export type { MusicChanges, MusicChangesDeps } from './changes-types'

/** Creates the change handler of one engine. */
export const createMusicChanges = (deps: MusicChangesDeps): MusicChanges => {
  let selection: MusicSelection = { mode: 'audio' }
  const pending = createPendingChange(deps)
  const sink = createSessionSink()
  const source = createSourceRows(sink.patch)

  const changes: MusicChanges = {
    begin(item) {
      pending.cancel()
      const { version, resolution } = item.payload
      // An audio item takes the viewer's last choice, a video one keeps its own.
      const mode =
        item.payload.mode === 'video' ? 'video' : readMusicPrefs().mode
      selection = { mode, version, resolution }
      sink.reset()
      sink.patch({ musicId: item.payload.musicId, ...selection })
      source.load(item, () => selection.version)
      return selection
    },
    fallBackToAudio() {
      selection = { ...selection, mode: 'audio', resolution: undefined }
      sink.patch({ mode: 'audio', resolution: undefined })
    },
    hold: sink.hold,
    publish: sink.publish,
    reportFailure: (signal, mode, url) =>
      reportFailure(signal, mode, url, sink.patch),
    async change(next) {
      const item = deps.getItem()
      if (!item) return false
      const target = { ...selection, ...next }
      if (isSameSelection(target, selection)) {
        pending.cancel()
        return true
      }
      const url = buildMusicSourceUrl({
        musicId: item.payload.musicId,
        ...target,
      })
      const from = deps.getActive()
      const to = deps.getElement(target.mode)
      const mine = pending.begin(to)
      const previous = { url: from.src, position: from.currentTime }
      const before = selection
      const wasPlaying = !from.paused
      patchMusicSession({
        isSwitching: true,
        notice: undefined,
        pendingMode: target.mode,
      })
      deps.freeze(true)
      deps.onSwitching(true)
      const guard = createLoadGuard(mine.signal, VIDEO_LOAD_TIMEOUT_MS)
      let hasFailed = false
      try {
        await transferPlayback({
          from,
          to,
          url,
          graph: deps.graph,
          rate: deps.getRate(),
          signal: guard.signal,
          retry: target.mode === 'video',
          onSwap: () => {
            selection = target
            deps.swap(to)
          },
          onRevert: () => {
            selection = before
            deps.swap(from)
          },
        })
        patchMusicSession({
          ...target,
          resolutions: getResolutionOptions(source.rows, target.version),
        })
        // A newer change took over while this one finished: it owns the rest.
        if (mine.signal.aborted) return false
        writeMusicPrefs({ mode: target.mode })
        deps.onChange()
        return true
      } catch {
        await undoFailedChange(mine.signal, from, to, previous, wasPlaying)
        hasFailed = !mine.signal.aborted
        return false
      } finally {
        guard.dispose()
        deps.freeze(false)
        if (pending.isCurrent(mine)) {
          patchMusicSession({ isSwitching: false, pendingMode: undefined })
          deps.onSwitching(false)
        }
        // After the loader is gone: the probe may take a while on a slow link.
        if (hasFailed)
          await changes.reportFailure(mine.signal, target.mode, url)
      }
    },
    changeVersion(version) {
      const kept = selection.resolution
      const options = getResolutionOptions(source.rows, version)
      const resolution = kept && options.includes(kept) ? kept : undefined
      return changes.change({ version, resolution })
    },
    getNormalize: () => musicSessionStore.getState().normalize,
    setNormalize: (isEnabled) => patchMusicSession({ normalize: isEnabled }),
  }
  return changes
}
