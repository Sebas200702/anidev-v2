/**
 * Episode controls: language, server and quality selection.
 *
 * @module domains/player/__tests__/engines/episode/episode-controls
 */
import { describe, expect, it, vi } from 'vitest'
import {
  m,
  setup,
  resetEpisodeControlsEachTest,
} from '@player/__tests__/helpers/episode-controls'

await vi.hoisted(
  () => import('@player/__tests__/helpers/episode-controls-mocks')
)

resetEpisodeControlsEachTest()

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
