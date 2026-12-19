/**
 * Mode, version and resolution changes of the music engine.
 *
 * @module domains/player/engines/audio/changes
 * @remarks
 * Keeps what the viewer chose for the playing track, loads its options from
 * `/sources`, mirrors both into the session and runs each change through
 * `transferPlayback`. A failed change leaves playback as it was and leaves a
 * notice for the surface to word.
 */
import type { MusicItem } from '@player/types'
import {
  buildMusicSourceUrl,
  getResolutionOptions,
} from '@player/utils/music-source'
import { VIDEO_LOAD_TIMEOUT_MS } from './constants'
import { createLoadGuard, reportFailure } from './failure'
import { createPendingChange, isSameSelection } from './pending'
import type { MusicChanges, MusicChangesDeps } from './changes-types'
import {
  musicSessionStore,
  patchMusicSession,
  readMusicPrefs,
  resetMusicSession,
  writeMusicPrefs,
} from './session'
import { applySourceOptions, fetchMusicSources } from './sources'
import type { SourceRow } from './sources'
import { restoreSource, transferPlayback } from './transfer'
import type { MusicSelection } from './types'

export type { MusicChanges, MusicChangesDeps } from './changes-types'

/** Creates the change handler of one engine. */
export const createMusicChanges = (deps: MusicChangesDeps): MusicChanges => {
  let selection: MusicSelection = { mode: 'audio' }
  let rows: SourceRow[] = []
  const pending = createPendingChange(deps)
  let rowsRequest: AbortController | undefined

  const loadRows = async (item: MusicItem, signal: AbortSignal) => {
    const loaded = await fetchMusicSources(item.payload.musicId, signal)
    if (signal.aborted) return
    rows = loaded
    applySourceOptions(rows, selection.version)
  }

  const changes: MusicChanges = {
    begin(item) {
      pending.cancel()
      rowsRequest?.abort()
      rowsRequest = new AbortController()
      const { version, resolution } = item.payload
      // An audio item takes the viewer's last choice, a video one keeps its own.
      const mode =
        item.payload.mode === 'video' ? 'video' : readMusicPrefs().mode
      selection = { mode, version, resolution }
      rows = []
      resetMusicSession()
      patchMusicSession({ musicId: item.payload.musicId, ...selection })
      void loadRows(item, rowsRequest.signal)
      return selection
    },
    fallBackToAudio() {
      selection = { ...selection, mode: 'audio', resolution: undefined }
      patchMusicSession({ mode: 'audio', resolution: undefined })
    },
    async change(next) {
      const item = deps.getItem()
      if (!item) return false
      const target = { ...selection, ...next }
      if (isSameSelection(target, selection)) {
        pending.cancel()
        return true
      }
      const from = deps.getActive()
      const to = deps.getElement(target.mode)
      const mine = pending.begin(to)
      const previous = { url: from.src, position: from.currentTime }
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
          url: buildMusicSourceUrl({
            musicId: item.payload.musicId,
            ...target,
          }),
          graph: deps.graph,
          rate: deps.getRate(),
          signal: guard.signal,
          onSwap: () => {
            selection = target
            deps.swap(to)
          },
        })
        patchMusicSession({
          ...target,
          resolutions: getResolutionOptions(rows, target.version),
        })
        writeMusicPrefs({ mode: target.mode })
        deps.onChange()
        return true
      } catch {
        if (from === to && !mine.signal.aborted)
          await restoreSource(from, previous.url, previous.position, wasPlaying)
        if (from !== to && !mine.signal.aborted) {
          // Stop the failed load from eating the bandwidth of the playing one.
          to.removeAttribute('src')
          to.load()
        }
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
          await reportFailure(
            mine.signal,
            target.mode,
            buildMusicSourceUrl({ musicId: item.payload.musicId, ...target })
          )
      }
    },
    changeVersion(version) {
      const kept = selection.resolution
      const options = getResolutionOptions(rows, version)
      const resolution = kept && options.includes(kept) ? kept : undefined
      return changes.change({ version, resolution })
    },
    getNormalize: () => musicSessionStore.getState().normalize,
    setNormalize: (isEnabled) => patchMusicSession({ normalize: isEnabled }),
  }
  return changes
}
