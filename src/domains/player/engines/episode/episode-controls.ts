/**
 * Episode-only actions: language, server, quality, subtitles, speed, resume.
 *
 * @module domains/player/engines/episode/episode-controls
 */
import { roomSessionStore } from '@player/services/room-session/store'
import type { playerStore } from '@player/stores/use-player-store/store'
import type { EngineEvent } from '@player/types'
import { applyQuality } from './after-load'
import type { EpisodeContext } from './context'
import { finishOpen } from './finish-open'
import type { QualityChoice } from './quality'
import { writeTitlePref } from './title-pref'
import { serversOf, subtitlesOf } from './selection'
import {
  type EpisodeControls,
  episodeSessionStore,
  patchSession,
} from './session'
import { isSameOption, languageKey } from './languages'
import { createSourceSwitch, pickLanguage, rememberLanguage } from './switch'
import { syncSubtitleTracks } from './video'

/** Controls plus the shared "reopen the current position" step. */
export interface EpisodeControlsBundle {
  public: EpisodeControls
  /** Runs after failover reopened a source; resumes playback if it was. */
  afterReopen: (wasPlaying: boolean) => Promise<void>
  /** Moves to a language by itself: same position, nothing remembered. */
  autoSelectLanguage: (key: string) => void
  /** Sets the speed here only; the engine's own `setRate`. */
  applyRate: (rate: number) => void
  /** The source switch: seeks and the held snapshot while one is pending. */
  switching: ReturnType<typeof createSourceSwitch>
}

/** Builds the controls of an engine over its context. */
export const createEpisodeControls = (
  ctx: EpisodeContext,
  store: typeof playerStore,
  emit: (event: EngineEvent) => void = () => undefined
): EpisodeControlsBundle => {
  const { video } = ctx
  const switchSource = createSourceSwitch(ctx, emit)
  const resumeIf = (wasPlaying: boolean) =>
    wasPlaying ? video.play().catch(() => undefined) : undefined
  /** Closes the resume prompt; the ask card also starts playback. */
  const answerResume = () => {
    const isAsk = episodeSessionStore.getState().resume.prompt === 'ask'
    patchSession({ resume: { prompt: 'none', savedAt: 0 } })
    if (isAsk) void resumeIf(true)
  }
  /** Sets the speed of this device's video, room or not. */
  const applyRate = (rate: number) => {
    Object.assign(video, { playbackRate: rate, defaultPlaybackRate: rate })
    store.setState((state) => ({ playback: { ...state.playback, rate } }))
    // Before the episode is open this is the player restoring a speed; a
    // room's speed is nobody's preference.
    if (ctx.isTitleOpen && ctx.item && !roomSessionStore.getState().room)
      writeTitlePref(ctx.item.payload.malId, { rate })
  }
  return {
    applyRate,
    switching: switchSource,
    afterReopen: async (wasPlaying) => {
      await finishOpen(ctx, video.currentTime)
      await resumeIf(wasPlaying)
    },
    autoSelectLanguage: (key) => pickLanguage(ctx, key, switchSource, true),
    public: {
      selectLanguage(key) {
        ctx.isLanguageManual = true
        pickLanguage(ctx, key, switchSource)
      },
      selectServer(id) {
        const choice = serversOf(ctx).find(({ source }) => source.id === id)
        if (!choice) return
        ctx.isLanguageManual = true
        const { source, option } = choice
        const previous = { option: ctx.option, isOff: ctx.isSubtitleOff }
        void switchSource({
          label: source.serverName ?? 'server',
          apply() {
            // A built-in server of the language moves the viewer to that
            // option (and back): its subtitles come with the video.
            if (!isSameOption(ctx.option, option)) {
              ctx.option = option
              ctx.isSubtitleOff = false
              rememberLanguage(ctx)
              ctx.failover.reset()
              patchSession({ selectedKey: languageKey(option) })
            }
            ctx.failover.select(id)
            ctx.titleServer = source.serverName ?? undefined
            if (ctx.item && source.serverName)
              writeTitlePref(ctx.item.payload.malId, {
                server: source.serverName,
              })
          },
          undo() {
            ctx.option = previous.option
            ctx.isSubtitleOff = previous.isOff
            rememberLanguage(ctx)
          },
        })
      },
      selectQuality(choice: QualityChoice) {
        const { quality } = store.getState().prefs.video
        const next =
          choice === 'auto'
            ? { mode: 'auto' as const, height: quality.height }
            : { mode: 'fixed' as const, height: choice.height }
        const setQuality = (value: typeof quality) =>
          store.setState((state) => ({
            prefs: {
              ...state.prefs,
              video: { ...state.prefs.video, quality: value },
            },
          }))
        setQuality(next)
        const { switchTo } = applyQuality(ctx, choice)
        if (switchTo === undefined) return
        void switchSource({
          label: choice === 'auto' ? 'auto quality' : `${choice.height}p`,
          apply: () => ctx.failover.select(switchTo),
          undo: () => setQuality(quality),
        })
      },
      selectSubtitle(language) {
        ctx.isSubtitleOff = language === null
        rememberLanguage(ctx)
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
        const { room } = roomSessionStore.getState()
        if (room) room.controls.setRate(rate)
        else applyRate(rate)
      },
      restartFromStart() {
        if (roomSessionStore.getState().room) return answerResume()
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
