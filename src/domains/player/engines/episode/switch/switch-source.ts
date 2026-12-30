/**
 * Source switch: loading state first, same position and playing state after,
 * and a way back when the new source cannot play.
 *
 * @module domains/player/engines/episode/switch/switch-source
 * @remarks
 * Mirrors the music engine's `isSwitching`: the session and the player store
 * show the loading cover (poster + spinner) synchronously, the old source is
 * replaced through failover at the same position, playback resumes if it was
 * playing, and the cover leaves at the first painted frame. A failure
 * reopens the previous source and leaves a notice (never a black frame).
 */
import { clientText } from '@shared/i18n/translate/client'
import type { EngineEvent, EngineSnapshot } from '@player/types'
import type { EpisodeContext } from '@player/engines/episode/context'
import { finishOpen } from '@player/engines/episode/finish-open'
import { patchSession } from '@player/engines/episode/session'
import { waitForPaintedFrame } from './paint'

/** How long the "Could not switch" notice stays in the session. */
const SWITCH_NOTICE_MS = 4000

/** One change of the playing source. */
export interface SourceSwitch {
  /** Names the target in the failure notice, e.g. `DUB`. */
  label: string
  /** Applies the pick (selection, failover target); runs after the cover. */
  apply: () => void
  /** Restores what `apply` changed beyond the playing source. */
  undo?: () => void
}

const isAbort = (error: unknown) =>
  error instanceof DOMException && error.name === 'AbortError'

/** Builds the switcher of one engine. */
export const createSourceSwitch = (
  ctx: EpisodeContext,
  emit: (event: EngineEvent) => void
) => {
  let current: object | undefined
  /**
   * Intent of the first switch of a burst. Replacing a source releases the
   * element (it pauses and rewinds), so a later switch reads that wreckage:
   * it reuses what the viewer had before the first click instead.
   */
  let burst: { wasPlaying: boolean; position: number } | undefined
  let noticeTimer: ReturnType<typeof setTimeout> | undefined
  /** Last duration the element reported (it reads 0 while released). */
  let knownDuration = 0
  const { video } = ctx
  const setSwitching = (isSwitching: boolean) => {
    patchSession({ isSwitching })
    emit({ type: 'switching', isSwitching })
  }
  const reopen = async (wasPlaying: boolean) => {
    const at = burst?.position ?? video.currentTime
    await ctx.failover.open(at)
    await finishOpen(ctx, at)
    // A seek made while the source opened wins over where it started.
    const latest = burst?.position
    if (latest !== undefined && latest !== at) video.currentTime = latest
    if (wasPlaying) await video.play().catch(() => undefined)
    await waitForPaintedFrame(video)
  }
  const revert = async (
    { label, undo }: SourceSwitch,
    previousId: string | undefined,
    wasPlaying: boolean
  ) => {
    undo?.()
    ctx.failover.reset()
    if (previousId) ctx.failover.select(previousId)
    try {
      await reopen(wasPlaying)
      patchSession({
        notice: clientText('Could not switch to {name}', { name: label }),
      })
      clearTimeout(noticeTimer)
      noticeTimer = setTimeout(
        () => patchSession({ notice: undefined }),
        SWITCH_NOTICE_MS
      )
    } catch (error) {
      if (!isAbort(error) && !ctx.controller.signal.aborted)
        emit({ type: 'error', message: 'sources-exhausted', fatal: true })
    }
  }

  const run = async (change: SourceSwitch): Promise<void> => {
    const mine = {}
    current = mine
    if (!burst && video.duration > 0) knownDuration = video.duration
    burst ??= { wasPlaying: !video.paused, position: video.currentTime }
    const { wasPlaying } = burst
    const previousId = ctx.playing?.id
    clearTimeout(noticeTimer)
    patchSession({ notice: undefined })
    setSwitching(true)
    try {
      change.apply()
      await reopen(wasPlaying)
    } catch (error) {
      if (isAbort(error) || current !== mine) return
      await revert(change, previousId, wasPlaying)
    } finally {
      if (current === mine) {
        burst = undefined
        setSwitching(false)
      }
    }
  }

  return Object.assign(run, {
    /** Whether a switch is still opening its source. */
    isPending: () => burst !== undefined,
    /**
     * What the player shows during a switch. The released element reads 0:00
     * with no duration, which would make the timeline unseekable and drop a
     * click on it: the viewer's position, duration and play state stand in.
     */
    hold(snapshot: EngineSnapshot): EngineSnapshot {
      if (!burst) {
        if (snapshot.duration > 0) knownDuration = snapshot.duration
        return snapshot
      }
      const isActive =
        snapshot.status === 'paused' || snapshot.status === 'idle'
      return {
        ...snapshot,
        position: burst.position,
        duration: snapshot.duration || knownDuration,
        status: isActive && burst.wasPlaying ? 'playing' : snapshot.status,
      }
    },
    /** A viewer seek during a switch becomes the position it opens at. */
    noteSeek(seconds: number) {
      if (burst) burst.position = seconds
    },
  })
}

export type SourceSwitcher = ReturnType<typeof createSourceSwitch>
