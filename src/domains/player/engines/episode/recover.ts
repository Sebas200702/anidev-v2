/**
 * Failover recovery: reopens the next source after a fatal media error.
 *
 * @module domains/player/engines/episode/recover
 * @remarks
 * Reopening releases the element (it pauses and rewinds), so a second fatal
 * error while the first recovery is still reopening would read that wreckage.
 * Overlapping recoveries reuse the play state and position the first one
 * captured, mirroring the burst of `switch/switch-source`.
 */
import type { EngineEvent } from '@player/types'
import type { EpisodeContext } from './context'
import { recoverForRoom } from './room-align'

/** Builds the recovery handler of one engine. */
export const createRecovery = (
  ctx: EpisodeContext,
  emit: (event: EngineEvent) => void,
  afterReopen: (wasPlaying: boolean) => Promise<void>
) => {
  const { video } = ctx
  let inFlight = 0
  let intent: { wasPlaying: boolean; position: number } | undefined
  return async () => {
    inFlight++
    intent ??= { wasPlaying: !video.paused, position: video.currentTime }
    const { wasPlaying, position } = intent
    try {
      await recoverForRoom(ctx, position)
      await afterReopen(wasPlaying)
    } catch {
      if (!ctx.controller.signal.aborted)
        emit({ type: 'error', message: 'sources-exhausted', fatal: true })
    } finally {
      if (--inFlight === 0) intent = undefined
    }
  }
}
