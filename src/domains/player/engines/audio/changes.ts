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
import type { AudioGraph } from './graph'
import {
  musicSessionStore,
  patchMusicSession,
  resetMusicSession,
} from './session'
import { applySourceOptions, fetchMusicSources } from './sources'
import type { SourceRow } from './sources'
import { restoreSource, transferPlayback } from './transfer'
import type { MusicSelection } from './types'

/** What the changes need from the engine. */
export interface MusicChangesDeps {
  graph: AudioGraph
  getItem: () => MusicItem | undefined
  getRate: () => number
  getActive: () => HTMLMediaElement
  getElement: (mode: 'audio' | 'video') => HTMLMediaElement
  /** Makes `element` the active one. */
  swap: (element: HTMLMediaElement) => void
  /** Silences element events while a source reloads in place. */
  freeze: (isFrozen: boolean) => void
  onChange: () => void
}

/** Handle over the viewer's choices for the playing track. */
export interface MusicChanges {
  /** Starts a track: resets the session and loads its options. */
  begin(item: MusicItem): MusicSelection
  /** Applies `next` over the current choice, keeping the position. */
  change(next: Partial<MusicSelection>): Promise<boolean>
  /** Switches version, keeping the resolution when that version has it. */
  changeVersion(version: number): Promise<boolean>
  getNormalize(): boolean
  setNormalize(isEnabled: boolean): void
}

/** Creates the change handler of one engine. */
export const createMusicChanges = (deps: MusicChangesDeps): MusicChanges => {
  let selection: MusicSelection = { mode: 'audio' }
  let rows: SourceRow[] = []
  let current: AbortController | undefined
  let rowsRequest: AbortController | undefined

  const loadRows = async (item: MusicItem, signal: AbortSignal) => {
    const loaded = await fetchMusicSources(item.payload.musicId, signal)
    if (signal.aborted) return
    rows = loaded
    applySourceOptions(rows, selection.version)
  }

  const changes: MusicChanges = {
    begin(item) {
      current?.abort()
      rowsRequest?.abort()
      rowsRequest = new AbortController()
      const { mode, version, resolution } = item.payload
      selection = { mode, version, resolution }
      rows = []
      resetMusicSession()
      patchMusicSession({ musicId: item.payload.musicId, ...selection })
      void loadRows(item, rowsRequest.signal)
      return selection
    },
    async change(next) {
      const item = deps.getItem()
      if (!item) return false
      const mine = new AbortController()
      current?.abort()
      current = mine
      const target = { ...selection, ...next }
      const from = deps.getActive()
      const to = deps.getElement(target.mode)
      const previous = { url: from.src, position: from.currentTime }
      const wasPlaying = !from.paused
      patchMusicSession({
        isSwitching: true,
        notice: undefined,
        pendingMode: target.mode,
      })
      deps.freeze(true)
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
          signal: mine.signal,
          onSwap: () => {
            selection = target
            deps.swap(to)
          },
        })
        patchMusicSession({
          ...target,
          resolutions: getResolutionOptions(rows, target.version),
        })
        deps.onChange()
        return true
      } catch {
        if (from === to && !mine.signal.aborted)
          await restoreSource(from, previous.url, previous.position, wasPlaying)
        if (!mine.signal.aborted)
          patchMusicSession({
            notice: target.mode === 'video' ? 'no-video' : 'switch-failed',
          })
        return false
      } finally {
        deps.freeze(false)
        if (current === mine)
          patchMusicSession({ isSwitching: false, pendingMode: undefined })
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
