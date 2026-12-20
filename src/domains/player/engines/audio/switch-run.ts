/**
 * One mode, version or resolution change of the music engine.
 *
 * @module domains/player/engines/audio/switch-run
 * @remarks
 * The audible element pauses at the start and the loader shows until the
 * other one is ready at the same position; a failed switch resumes the old one.
 */
import type { MusicItem } from '@player/types'
import {
  buildMusicSourceUrl,
  getResolutionOptions,
} from '@player/utils/music-source'
import { VIDEO_LOAD_TIMEOUT_MS } from './constants'
import { undoFailedChange } from './change-recovery'
import type { MusicChanges, MusicChangesDeps } from './changes-types'
import { createLoadGuard } from './failure'
import { unloadElement } from './helpers'
import type { createPendingChange } from './pending'
import type { SessionSink } from './session-sink'
import type { SourceRows } from './source-rows'
import { transferPlayback } from './transfer'
import type { MusicSelection } from './types'
import { NoVideoError, hasVideoFor } from './video-check'

/** What a switch works with. */
export interface SwitchEnv {
  deps: MusicChangesDeps
  pending: ReturnType<typeof createPendingChange>
  sink: SessionSink
  source: SourceRows
  getSelection(): MusicSelection
  setSelection(selection: MusicSelection): void
  reportFailure: MusicChanges['reportFailure']
}

/** Puts the elements back after a failed switch; says why it failed. */
const recover = async (
  env: SwitchEnv,
  run: {
    from: HTMLMediaElement
    to: HTMLMediaElement
    previous: { url: string; position: number }
    mine: AbortController
    noVideo: AbortController
  }
): Promise<'no-video' | 'failed' | undefined> => {
  const { from, to, previous, mine, noVideo } = run
  const wantsPlay = env.pending.wantsPlay()
  await undoFailedChange(mine.signal, from, to, previous, wantsPlay)
  if (mine.signal.aborted || env.deps.signal?.aborted) return undefined
  // The old element was paused for the switch: give it its sound back.
  if (from !== to && wantsPlay)
    await env.deps
      .getActive()
      .play()
      .catch(() => {})
  return noVideo.signal.aborted ? 'no-video' : 'failed'
}

/** Lifts the freeze and the loader, unless a newer change took them over. */
const endSwitch = (env: SwitchEnv, mine: AbortController) => {
  if (env.pending.isCurrent(mine) || env.pending.isIdle())
    env.deps.freeze(false)
  if (!env.pending.isCurrent(mine)) return
  env.pending.finish(mine)
  env.sink.patch({
    isSwitching: false,
    isBuffering: false,
    pendingMode: undefined,
  })
  env.deps.onSwitching(false)
}

/** Moves playback to `target`; `false` when it failed or was superseded. */
export const runSwitch = async (
  env: SwitchEnv,
  item: MusicItem,
  target: MusicSelection
): Promise<boolean> => {
  const url = buildMusicSourceUrl({ musicId: item.payload.musicId, ...target })
  const from = env.deps.getActive()
  const to = env.deps.getElement(target.mode)
  const mine = env.pending.begin(to, !from.paused)
  const before = env.getSelection()
  const previous = { url: from.src, position: from.currentTime }
  env.sink.patch({
    isSwitching: true,
    isBuffering: true,
    notice: undefined,
    pendingMode: target.mode,
  })
  env.deps.freeze(true)
  env.deps.onSwitching(true)
  if (from !== to) from.pause()
  const noVideo = new AbortController()
  const guard = createLoadGuard(
    AbortSignal.any([
      mine.signal,
      noVideo.signal,
      ...(env.deps.signal ? [env.deps.signal] : []),
    ]),
    VIDEO_LOAD_TIMEOUT_MS
  )
  if (target.mode === 'video')
    void hasVideoFor(env.source, target.version).then((hasVideo) => {
      if (!hasVideo) noVideo.abort(new NoVideoError())
    })
  let failure: 'no-video' | 'failed' | undefined
  try {
    await transferPlayback({
      from,
      to,
      url,
      graph: env.deps.graph,
      rate: env.deps.getRate(),
      signal: guard.signal,
      retry: target.mode === 'video',
      wantsPlay: env.pending.wantsPlay,
      onSwap: () => {
        env.setSelection(target)
        env.deps.swap(to)
      },
      onRevert: () => {
        env.setSelection(before)
        env.deps.swap(from)
      },
    })
    env.sink.patch({
      ...target,
      resolutions: getResolutionOptions(env.source.rows, target.version),
    })
    // A newer change took over while this one finished: it owns the rest.
    if (mine.signal.aborted) return false
    if (from !== to && from !== env.deps.getElement('audio'))
      unloadElement(from)
    env.deps.onChange()
    return true
  } catch {
    failure = await recover(env, { from, to, previous, mine, noVideo })
    return false
  } finally {
    guard.dispose()
    endSwitch(env, mine)
    if (failure === 'no-video')
      env.sink.patch({ notice: 'no-video', hasVideo: false })
    // After the loader is gone: the probe may take a while on a slow link.
    else if (failure) await env.reportFailure(mine.signal, target.mode, url)
  }
}
