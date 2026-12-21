/**
 * Keeps the session's preview source in step with the playing source.
 *
 * @module domains/player/engines/episode/previews/refresh
 */
import type { EpisodeContext } from '@player/engines/episode/context'
import { patchSession } from '@player/engines/episode/session'
import { isDataSaverOn, loadPreviewSource } from './load'

/** Builds the callback that reloads the preview source after a source opened. */
export const createPreviewRefresh =
  (ctx: EpisodeContext, fetchImpl?: typeof fetch) => () => {
    const { signal } = ctx.controller
    void loadPreviewSource(ctx.playing, signal, {
      fetchImpl,
      isDataSaver: isDataSaverOn(),
    }).then((preview) => {
      if (!signal.aborted) patchSession({ preview })
    })
  }
