/**
 * First load of an episode: sources, language, resume and failover.
 *
 * @module domains/player/engines/episode/open-playback
 */
import { sourcesExhausted } from '@player/errors'
import type { EpisodeItem } from '@player/types'
import type { EpisodeContext } from './context'
import type { EpisodeEngineDeps } from './deps'
import { finishOpen } from './finish-open'
import { getPlaybackUrl, pollPlayback } from './playback'
import { createProgressRecorder, loadSavedProgress } from './progress'
import { resolveResume } from './resume'
import { chooseOption, publishSelection } from './selection'
import { readTitlePref } from './title-pref'
import { patchSession } from './session'
import type { PlaybackData } from './types'

const hasSources = ({ sources }: PlaybackData) =>
  sources.sub.length + sources.dub.length > 0

/** Waits for the first playback that has a source; later answers refresh. */
const waitForSources = (
  ctx: EpisodeContext,
  item: EpisodeItem,
  deps: EpisodeEngineDeps
) =>
  new Promise<void>((resolve, reject) => {
    const { malId, number } = item.payload
    const { signal } = ctx.controller
    let isSettled = false
    const poll = deps.poll ?? pollPlayback
    void poll({
      url: getPlaybackUrl(malId, number),
      signal,
      fetchImpl: deps.fetchImpl,
      onData: (data) => {
        ctx.data = data
        if (isSettled) return publishSelection(ctx)
        if (!hasSources(data)) return
        isSettled = true
        resolve()
      },
    }).then(() => {
      if (isSettled) return
      isSettled = true
      reject(
        signal.aborted
          ? new DOMException('Load aborted', 'AbortError')
          : sourcesExhausted(item.uid)
      )
    })
  })

/**
 * Loads the item: resolves its playback, resume position and source.
 *
 * @param startAt - Explicit start (restored session); 0 applies the resume rule
 */
export const openPlayback = async (
  ctx: EpisodeContext,
  item: EpisodeItem,
  startAt: number,
  deps: EpisodeEngineDeps
): Promise<void> => {
  const { malId, number, episodeId } = item.payload
  const saved =
    startAt > 0
      ? Promise.resolve(undefined)
      : loadSavedProgress(malId, number, deps.fetchImpl, ctx.controller.signal)
  await waitForSources(ctx, item, deps)
  const progress = await saved
  const plan = resolveResume(
    ctx.getPrefs().video.resume,
    progress?.seconds ?? 0,
    progress?.duration || item.durationSeconds
  )
  const from = startAt > 0 ? startAt : plan.startAt
  chooseOption(ctx)
  ctx.failover.reset()
  await ctx.failover.open(from)
  ctx.isHeldForChoice = startAt === 0 && plan.prompt === 'ask'
  patchSession({
    resume: {
      prompt: startAt > 0 ? 'none' : plan.prompt,
      savedAt: plan.savedAt,
    },
  })
  await finishOpen(ctx, ctx.video.currentTime || from)
  ctx.recorder = createProgressRecorder({
    malId,
    episodeId: Number(episodeId) || undefined,
    number,
  })
  const { rate } = readTitlePref(malId)
  if (rate) ctx.video.playbackRate = rate
  ctx.isTitleOpen = true
  ctx.askLanguage?.()
}
