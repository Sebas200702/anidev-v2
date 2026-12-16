/**
 * Episode controls: language, server and quality selection.
 *
 * @module domains/player/__tests__/engines/episode/episode-controls
 */
import type { EpisodeContext } from '@player/engines/episode/context'
import { createEpisodeControls } from '@player/engines/episode/episode-controls'
import { resetSession } from '@player/engines/episode/session'
import { createPlayerStore } from '@player/stores/use-player-store/store'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { FakeVideo } from '../../helpers/video'

const m = vi.hoisted(() => ({
  applyQuality: vi.fn(),
  finishOpen: vi.fn(),
  serversOf: vi.fn(),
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
  serversOf: m.serversOf,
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

const soft = {
  kind: 'sub' as const,
  language: 'es',
  label: 'Español',
  sources: ['s2'],
}
const builtIn = {
  kind: 'hardsub' as const,
  language: 'es',
  label: 'Español',
  sources: ['h1'],
}

describe('createEpisodeControls', () => {
  it('delegates the language pick to the switcher', () => {
    const { ctx, public: controls } = setup()
    controls.selectLanguage('sub:ja')
    expect(m.pickLanguage).toHaveBeenCalledWith(ctx, 'sub:ja', m.switchSource)
  })

  it('switches to the chosen server through failover', () => {
    const { ctx, public: controls } = setup()
    ctx.option = soft
    m.serversOf.mockReturnValue([
      { source: { id: 's2', serverName: 'Beta' }, option: soft },
    ])
    controls.selectServer('s2')
    const request = m.switchSource.mock.calls[0][0]
    expect(request.label).toBe('Beta')
    request.apply()
    expect(ctx.failover.select).toHaveBeenCalledWith('s2')
  })

  it('moves to the built-in option when a hardsub server is picked', () => {
    const { ctx, public: controls } = setup()
    ctx.option = soft as never
    ctx.failover.reset = vi.fn()
    m.serversOf.mockReturnValue([
      { source: { id: 'h1', serverName: 'Tio' }, option: builtIn },
    ])
    controls.selectServer('h1')
    const request = m.switchSource.mock.calls[0][0]
    request.apply()
    expect(ctx.option).toBe(builtIn)
    expect(ctx.failover.reset).toHaveBeenCalled()
    expect(ctx.failover.select).toHaveBeenCalledWith('h1')
    request.undo()
    expect(ctx.option).toBe(soft)
  })

  it('ignores an unknown server', () => {
    const { public: controls } = setup()
    m.serversOf.mockReturnValue([])
    controls.selectServer('ghost')
    expect(m.switchSource).not.toHaveBeenCalled()
  })

  it('stores a fixed quality and switches source with an undo', () => {
    const { ctx, store, public: controls } = setup()
    const previous = store.getState().prefs.video.quality
    m.applyQuality.mockReturnValue({ switchTo: 'hd' })

    controls.selectQuality({ height: 720 } as never)

    expect(store.getState().prefs.video.quality).toEqual({
      mode: 'fixed',
      height: 720,
    })
    const request = m.switchSource.mock.calls[0][0]
    expect(request.label).toBe('720p')
    request.apply()
    expect(ctx.failover.select).toHaveBeenCalledWith('hd')
    request.undo()
    expect(store.getState().prefs.video.quality).toEqual(previous)
  })

  it('keeps the stored height when going back to auto', () => {
    const { store, public: controls } = setup()
    const { height } = store.getState().prefs.video.quality
    m.applyQuality.mockReturnValue({})
    controls.selectQuality('auto')
    expect(store.getState().prefs.video.quality).toEqual({
      mode: 'auto',
      height,
    })
    expect(m.switchSource).not.toHaveBeenCalled()
  })

  it('labels an automatic switch', () => {
    const { public: controls } = setup()
    m.applyQuality.mockReturnValue({ switchTo: 'abr' })
    controls.selectQuality('auto')
    expect(m.switchSource.mock.calls[0][0].label).toBe('auto quality')
  })
})
