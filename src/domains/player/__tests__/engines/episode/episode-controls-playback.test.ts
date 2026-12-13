/**
 * Episode controls: subtitles, rate, resume prompt, picture in picture and reopen.
 *
 * @module domains/player/__tests__/engines/episode/episode-controls-playback
 */
import type { EpisodeContext } from '@player/engines/episode/context'
import { createEpisodeControls } from '@player/engines/episode/episode-controls'
import {
  episodeSessionStore,
  patchSession,
  resetSession,
} from '@player/engines/episode/session'
import { createPlayerStore } from '@player/stores/use-player-store/store'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { FakeVideo } from '../../helpers/video'

const m = vi.hoisted(() => ({
  applyQuality: vi.fn(),
  finishOpen: vi.fn(),
  candidatesOf: vi.fn(),
  subtitlesOf: vi.fn(),
  switchSource: vi.fn(),
  pickLanguage: vi.fn(),
  rememberLanguage: vi.fn(),
  syncSubtitleTracks: vi.fn(),
}))

vi.mock('@player/engines/episode/after-load', () => ({
  applyQuality: m.applyQuality,
}))
vi.mock('@player/engines/episode/finish-open', () => ({
  finishOpen: m.finishOpen,
}))
vi.mock('@player/engines/episode/selection', () => ({
  candidatesOf: m.candidatesOf,
  subtitlesOf: m.subtitlesOf,
}))
vi.mock('@player/engines/episode/switch', () => ({
  createSourceSwitch: () => m.switchSource,
  pickLanguage: m.pickLanguage,
  rememberLanguage: m.rememberLanguage,
}))
vi.mock('@player/engines/episode/video', () => ({
  syncSubtitleTracks: m.syncSubtitleTracks,
}))

const setup = () => {
  const video = new FakeVideo()
  video.play = vi.fn().mockResolvedValue(undefined)
  const ctx = {
    video,
    failover: { select: vi.fn() },
    createTrack: vi.fn(),
    watchCues: vi.fn(),
  } as unknown as EpisodeContext
  const store = createPlayerStore()
  const bundle = createEpisodeControls(ctx, store)
  return { video, ctx, store, ...bundle }
}

beforeEach(() => {
  vi.resetAllMocks()
  resetSession()
})

describe('createEpisodeControls playback', () => {
  it('selects a subtitle language and syncs the text tracks', () => {
    const { ctx, video, public: controls } = setup()
    const tracks = [{ srcLang: 'es', label: 'Español' }]
    m.subtitlesOf.mockReturnValue(tracks)
    controls.selectSubtitle('es')
    expect(ctx.isSubtitleOff).toBe(false)
    expect(episodeSessionStore.getState()).toMatchObject({
      subtitleLanguage: 'es',
      isSubtitleOff: false,
    })
    expect(m.syncSubtitleTracks).toHaveBeenCalledWith(
      video,
      tracks,
      'Español',
      ctx.createTrack
    )
    expect(ctx.watchCues).toHaveBeenCalled()
    expect(m.rememberLanguage).toHaveBeenCalledWith(ctx)
  })

  it('turns subtitles off with null', () => {
    const { ctx, public: controls } = setup()
    m.subtitlesOf.mockReturnValue([])
    controls.selectSubtitle(null)
    expect(ctx.isSubtitleOff).toBe(true)
    expect(episodeSessionStore.getState()).toMatchObject({
      subtitleLanguage: null,
      isSubtitleOff: true,
    })
  })

  it('sets the playback rate on the video and in the store', () => {
    const { video, store, public: controls } = setup()
    controls.setRate(2)
    expect(video.playbackRate).toBe(2)
    expect(store.getState().playback.rate).toBe(2)
  })

  it('restarting drops the ask prompt and resumes playback', () => {
    const { video, public: controls } = setup()
    video.currentTime = 90
    patchSession({ resume: { prompt: 'ask', savedAt: 90 } })
    controls.restartFromStart()
    expect(video.currentTime).toBe(0)
    expect(episodeSessionStore.getState().resume.prompt).toBe('none')
    expect(video.play).toHaveBeenCalledOnce()
  })

  it('toggles the document picture in picture when there is one', () => {
    const { ctx, public: controls } = setup()
    const toggle = vi.fn()
    ctx.pip = { toggle } as never
    controls.togglePip()
    expect(toggle).toHaveBeenCalledOnce()
  })

  it('enters and leaves native picture in picture', () => {
    const { video, public: controls } = setup()
    const request = vi.fn().mockResolvedValue(undefined)
    const exit = vi.fn().mockResolvedValue(undefined)
    Object.assign(video, { requestPictureInPicture: request })
    const doc = { pictureInPictureElement: null, exitPictureInPicture: exit }
    vi.stubGlobal('document', doc)
    controls.togglePip()
    expect(request).toHaveBeenCalledOnce()
    doc.pictureInPictureElement = video as never
    controls.togglePip()
    expect(exit).toHaveBeenCalledOnce()
    vi.unstubAllGlobals()
  })

  it('reopens at the current position and resumes only if it was playing', async () => {
    const { video, afterReopen } = setup()
    video.currentTime = 33
    await afterReopen(false)
    expect(m.finishOpen).toHaveBeenCalledWith(expect.anything(), 33)
    expect(video.play).not.toHaveBeenCalled()
    await afterReopen(true)
    expect(video.play).toHaveBeenCalledOnce()
  })
})
