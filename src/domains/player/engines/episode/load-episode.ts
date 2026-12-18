/**
 * Opening an episode in the engine: abort the previous load, reset the
 * session, open playback and load the skip segments.
 *
 * @module domains/player/engines/episode/load-episode
 */
import type { EngineEvent, EngineLoadOptions, EpisodeItem } from '@player/types'
import { loadChapters } from './after-load'
import { fetchSkipSegments } from './chapters'
import type { EpisodeContext } from './context'
import type { EpisodeEngineDeps } from './deps'
import { openPlayback } from './open-playback'
import { resetSession } from './session'

/** Loads `item` into the engine behind `ctx`; resolves once it can play. */
export const loadEpisode = async (
  ctx: EpisodeContext,
  emit: (event: EngineEvent) => void,
  deps: EpisodeEngineDeps,
  item: EpisodeItem,
  { startAt, signal }: EngineLoadOptions
): Promise<void> => {
  const { video } = ctx
  ctx.recorder?.flush(video.currentTime, video.duration)
  ctx.controller.abort()
  ctx.controller = new AbortController()
  signal.addEventListener('abort', () => ctx.controller.abort(), {
    once: true,
  })
  resetSession()
  ctx.item = item
  ctx.isTitleOpen = false
  ctx.titleServer = undefined
  ctx.option = undefined
  ctx.playing = undefined
  ctx.isLoading = true
  try {
    await openPlayback(ctx, item, startAt ?? 0, deps)
  } finally {
    ctx.isLoading = false
  }
  emit({ type: 'ready' })
  void loadChapters(
    ctx,
    video.duration,
    deps.fetchSegments ?? fetchSkipSegments
  )
}
