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
import { handleLateLanguage } from './late-language'
import { getPlaybackUrl, NOT_AIRED, pollPlayback } from './playback'
import { followPlayback } from './playback-update'
import { createProgressRecorder, loadSavedProgress } from './progress'
import { openForRoom } from './room-align'
import { loadDurations, roomVersionOf } from './room-version'
import { isInRoom } from '@player/services/room-state'
import { resolveResume } from './resume'
import { chooseOption, publishSelection } from './selection'
import { readTitlePref } from './title-pref'
import { patchSession } from './session'
import type { PlaybackData } from './types'

const hasSources = ({ sources }: PlaybackData) =>
  sources.sub.length + sources.dub.length > 0

/** Tells the player why nothing will play, unless the load was replaced. */
const noteRefusal = (outcome: unknown, isCurrent: boolean) => {
  if (isCurrent && outcome === NOT_AIRED) patchSession({ isNotAired: true })
}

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
        const previous = ctx.data
        ctx.data = data
        if (isSettled) {
          publishSelection(ctx)
          followPlayback(ctx, previous)
          return handleLateLanguage(ctx, signal)
        }
        if (!hasSources(data)) return
        isSettled = true
        ctx.isPlaybackPending = true
        resolve()
      },
    }).then((outcome) => {
      // A replaced load must not touch the state of the one that follows.
      const isCurrent = ctx.controller.signal === signal && !signal.aborted
      if (isCurrent) ctx.isPlaybackPending = false
      if (isSettled) {
        // Polling ended: "Ask me" can be judged on every language there is.
        if (isCurrent && ctx.isTitleOpen && !ctx.isLanguageManual)
          ctx.askLanguage?.()
        return
      }
      isSettled = true
      noteRefusal(outcome, isCurrent)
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
  // Every await below may outlive this load: a replaced one stops here, never
  // touching the source, recorder or session of the load that replaced it.
  const { signal } = ctx.controller
  ctx.isPlaybackPending = false
  ctx.isLanguageManual = false
  ctx.hasOfferedLateLanguage = false
  ctx.lateLanguageKey = undefined
  const saved =
    startAt > 0
      ? Promise.resolve(undefined)
      : loadSavedProgress(malId, number, deps.fetchImpl, signal)
  await waitForSources(ctx, item, deps)
  const measured = loadDurations(ctx, () => ctx.alignToRoom?.(), deps.fetchImpl)
  // The room already has a version: know what matches it before choosing.
  if (roomVersionOf(ctx)) await measured
  const progress = await saved
  signal.throwIfAborted()
  const plan = resolveResume(
    ctx.getPrefs().video.resume,
    progress?.seconds ?? 0,
    progress?.duration || item.durationSeconds
  )
  const from = startAt > 0 ? startAt : plan.startAt
  chooseOption(ctx)
  ctx.failover.reset()
  await openForRoom(ctx, from)
  signal.throwIfAborted()
  ctx.isHeldForChoice = startAt === 0 && plan.prompt === 'ask'
  patchSession({
    resume: {
      prompt: startAt > 0 ? 'none' : plan.prompt,
      savedAt: plan.savedAt,
    },
  })
  await finishOpen(ctx, ctx.video.currentTime || from)
  signal.throwIfAborted()
  ctx.recorder = createProgressRecorder({
    malId,
    episodeId: Number(episodeId) || undefined,
    number,
  })
  const { rate } = readTitlePref(malId)
  if (rate && !isInRoom())
    Object.assign(ctx.video, { playbackRate: rate, defaultPlaybackRate: rate })
  ctx.isTitleOpen = true
  ctx.alignToRoom?.()
  // Polls that landed while opening are judged now; "Ask me" waits for them.
  handleLateLanguage(ctx, signal)
  if (!ctx.isPlaybackPending) ctx.askLanguage?.()
}
