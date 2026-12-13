/**
 * Episode-only actions: language, server, quality, subtitles, speed, resume.
 *
 * @module domains/player/engines/episode/episode-controls
 */
import type { playerStore } from '@player/stores/use-player-store/store'
import { applyQuality } from './after-load'
import type { EpisodeContext } from './context'
import { activeSubtitleLabel, finishOpen } from './finish-open'
import { languageKey } from './languages'
import { writeLanguagePref } from './language-pref'
import type { QualityChoice } from './quality'
import { candidatesOf, publishSelection, subtitlesOf } from './selection'
import {
  type EpisodeControls,
  episodeSessionStore,
  patchSession,
} from './session'
import { syncSubtitleTracks } from './video'

/** Controls plus the shared "reopen the current position" step. */
export interface EpisodeControlsBundle {
  public: EpisodeControls
  /** Runs after failover reopened a source; resumes playback if it was. */
  afterReopen: (wasPlaying: boolean) => Promise<void>
}

/** Builds the controls of an engine over its context. */
export const createEpisodeControls = (
  ctx: EpisodeContext,
  store: typeof playerStore
): EpisodeControlsBundle => {
  const { video } = ctx
  const rememberLanguage = () => {
    if (!ctx.item || !ctx.option) return
    writeLanguagePref(ctx.item.payload.malId, {
      key: languageKey(ctx.option),
      isSubtitleOff: ctx.isSubtitleOff === true,
    })
  }
  const resumeIf = (wasPlaying: boolean) =>
    wasPlaying ? video.play().catch(() => undefined) : undefined
  /** Closes the resume prompt; the ask card also starts playback. */
  const answerResume = () => {
    const isAsk = episodeSessionStore.getState().resume.prompt === 'ask'
    patchSession({ resume: { prompt: 'none', savedAt: 0 } })
    if (isAsk) void resumeIf(true)
  }
  const reopen = async () => {
    const wasPlaying = !video.paused
    const position = video.currentTime
    try {
      await ctx.failover.open(position)
      await finishOpen(ctx, position)
      await resumeIf(wasPlaying)
    } catch {
      // Failover exhausted while switching by hand: the viewer can pick again.
    }
  }

  return {
    afterReopen: async (wasPlaying) => {
      await finishOpen(ctx, video.currentTime)
      await resumeIf(wasPlaying)
    },
    public: {
      selectLanguage(key) {
        const option = ctx.data?.languages.find((o) => languageKey(o) === key)
        if (!option) return
        ctx.option = option
        ctx.isSubtitleOff = false
        rememberLanguage()
        ctx.failover.reset()
        const playingId = ctx.playing?.id
        if (playingId !== undefined && option.sources.includes(playingId)) {
          ctx.failover.select(playingId)
          publishSelection(ctx)
          syncSubtitleTracks(
            video,
            subtitlesOf(ctx),
            activeSubtitleLabel(ctx),
            ctx.createTrack
          )
          ctx.watchCues?.()
          return
        }
        void reopen()
      },
      selectServer(id) {
        if (!candidatesOf(ctx).some((source) => source.id === id)) return
        ctx.failover.select(id)
        void reopen()
      },
      selectQuality(choice: QualityChoice) {
        const { quality } = store.getState().prefs.video
        const next =
          choice === 'auto'
            ? { mode: 'auto' as const, height: quality.height }
            : { mode: 'fixed' as const, height: choice.height }
        store.setState((state) => ({
          prefs: {
            ...state.prefs,
            video: { ...state.prefs.video, quality: next },
          },
        }))
        const { switchTo } = applyQuality(ctx, choice)
        if (switchTo === undefined) return
        ctx.failover.select(switchTo)
        void reopen()
      },
      selectSubtitle(language) {
        ctx.isSubtitleOff = language === null
        rememberLanguage()
        const tracks = subtitlesOf(ctx)
        const label = tracks.find((t) => t.srcLang === language)?.label ?? null
        patchSession({
          subtitleLanguage: label === null ? null : language,
          isSubtitleOff: language === null,
        })
        syncSubtitleTracks(video, tracks, label, ctx.createTrack)
        ctx.watchCues?.()
      },
      setRate(rate) {
        video.playbackRate = rate
        store.setState((state) => ({ playback: { ...state.playback, rate } }))
      },
      restartFromStart() {
        video.currentTime = 0
        answerResume()
      },
      dismissResume: answerResume,
      togglePip() {
        if (ctx.pip) return void ctx.pip.toggle()
        const isActive = document.pictureInPictureElement === video
        const action = isActive
          ? document.exitPictureInPicture()
          : video.requestPictureInPicture()
        action.catch(() => undefined)
      },
    },
  }
}
