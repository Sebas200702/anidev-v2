/**
 * The failover of one engine: opens sources on its element, only the room's
 * cut while a room is on.
 *
 * @module domains/player/engines/episode/engine-failover
 */
import { sourcesExhausted } from '@player/errors'
import { loadChapters } from './load-chapters'
import type { EpisodeContext } from './context'
import type { EpisodeEngineDeps } from './deps'
import { createFailover, type FailoverDeps } from './failover'
import { fitsRoom, noteCut } from './room-version'
import { candidatesOf } from './selection'
import { patchSession } from './session'

/**
 * @param onFatal - The source playing died
 * @param report - Tells the server about a broken source
 * @param fetchSegments - Reads the skip segments of each opened source
 */
export const createEngineFailover = (
  ctx: EpisodeContext,
  onFatal: () => void,
  report: FailoverDeps['report'],
  fetchSegments: NonNullable<EpisodeEngineDeps['fetchSegments']>
) =>
  createFailover({
    getCandidates: () => candidatesOf(ctx),
    attach: async (source, startAt) => {
      const result = await ctx.driver.attach(source, {
        startAt,
        signal: ctx.controller.signal,
        onFatal,
        onLevel: (height) => patchSession({ activeHeight: height || null }),
      })
      noteCut(ctx, source.id)
      ctx.heights = result.heights
      ctx.playing = source
      void loadChapters(ctx, ctx.video.duration, fetchSegments)
      ctx.sceneHook?.onSource()
    },
    // Another cut than the room's is not a broken source.
    report: (source) => {
      if (fitsRoom(ctx, source.id)) report(source)
    },
    onExhausted: () => sourcesExhausted(ctx.item?.uid ?? 'episode'),
  })
