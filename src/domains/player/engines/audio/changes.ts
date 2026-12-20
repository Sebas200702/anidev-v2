/**
 * Mode, version and resolution changes of the music engine.
 *
 * @module domains/player/engines/audio/changes
 * @remarks Keeps the viewer's choices for the playing track, loads its options
 * from `/sources`, mirrors both into the session and runs each change through
 * `transferPlayback`. The audible element pauses when a switch starts; a
 * failed change gives playback back as it was. The viewer's mode is stored
 * when chosen, so a change that never finishes cannot revert it.
 */
import { getResolutionOptions } from '@player/utils/music-source'
import { reportFailure } from './failure'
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
import { runSwitch, type SwitchEnv } from './switch-run'
import { isVideoMissing } from './video-check'
import type { MusicSelection } from './types'

export type { MusicChanges, MusicChangesDeps } from './changes-types'

/** Creates the change handler of one engine. */
export const createMusicChanges = (deps: MusicChangesDeps): MusicChanges => {
  let selection: MusicSelection = { mode: 'audio' }
  let inflight: { target: MusicSelection; result: Promise<boolean> } | undefined
  const sink = createSessionSink()
  const pending = createPendingChange({ ...deps, patch: sink.patch })
  const source = createSourceRows(sink.patch)
  const env: SwitchEnv = {
    deps,
    pending,
    sink,
    source,
    getSelection: () => selection,
    setSelection: (next) => {
      selection = next
    },
    reportFailure: (signal, mode, url) =>
      changes.reportFailure(signal, mode, url),
  }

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
    getMode: () => selection.mode,
    setBuffering: (isBuffering) => sink.patch({ isBuffering }),
    isSwitching: pending.isRunning,
    setWantsPlay: pending.setWantsPlay,
    fallBackToAudio() {
      selection = { ...selection, mode: 'audio', resolution: undefined }
      sink.patch({ mode: 'audio', resolution: undefined })
    },
    hold: sink.hold,
    publish: sink.publish,
    reportFailure: (signal, mode, url) =>
      reportFailure(signal, mode, url, sink.patch),
    isVideoMissing: (signal, url) =>
      isVideoMissing(source, selection.version, url, signal),
    change(next) {
      const item = deps.getItem()
      if (!item) return Promise.resolve(false)
      // Stored at the click: later tracks follow it even if this change fails
      // or a newer one aborts it.
      if (next.mode) writeMusicPrefs({ mode: next.mode })
      const target = { ...selection, ...next }
      if (isSameSelection(target, selection)) {
        const wasRunning = pending.isRunning()
        inflight = undefined
        pending.cancel()
        deps.freeze(false)
        if (wasRunning && pending.wantsPlay())
          void deps
            .getActive()
            .play()
            .catch(() => {})
        return Promise.resolve(true)
      }
      if (inflight && isSameSelection(target, inflight.target))
        return inflight.result
      const result = runSwitch(env, item, target)
      const slot = { target, result }
      inflight = slot
      void result.finally(() => {
        if (inflight === slot) inflight = undefined
      })
      return result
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
