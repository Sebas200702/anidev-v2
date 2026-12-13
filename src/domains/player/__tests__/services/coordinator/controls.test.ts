/**
 * The control facades forward to the active coordinator and no-op before it.
 *
 * @module domains/player/__tests__/services/coordinator/controls
 */
import {
  type PlaybackControls,
  playbackControls,
  setActiveControls,
} from '@player/services/coordinator/controls'
import {
  type ExtrasControls,
  musicExtrasControls,
  setActiveExtrasControls,
} from '@player/services/music-extras/controls'
import { afterEach, describe, expect, it, vi } from 'vitest'

afterEach(() => {
  setActiveControls(undefined)
  setActiveExtrasControls(undefined)
})

describe('playbackControls', () => {
  it('does nothing before the shell installs a coordinator', () => {
    expect(() => {
      playbackControls.play()
      playbackControls.seek(3)
      playbackControls.retry()
    }).not.toThrow()
  })

  it('forwards every action with its arguments', () => {
    const active: PlaybackControls = {
      play: vi.fn(),
      pause: vi.fn(),
      toggle: vi.fn(),
      seek: vi.fn(),
      setVolume: vi.fn(),
      setRate: vi.fn(),
      setCaptions: vi.fn(),
      retry: vi.fn(),
    }
    setActiveControls(active)
    playbackControls.play()
    playbackControls.pause()
    playbackControls.toggle()
    playbackControls.seek(42)
    playbackControls.setVolume(0.5)
    playbackControls.setRate(1.5)
    playbackControls.setCaptions('es')
    playbackControls.retry()
    expect(active.play).toHaveBeenCalledOnce()
    expect(active.pause).toHaveBeenCalledOnce()
    expect(active.toggle).toHaveBeenCalledOnce()
    expect(active.seek).toHaveBeenCalledWith(42)
    expect(active.setVolume).toHaveBeenCalledWith(0.5)
    expect(active.setRate).toHaveBeenCalledWith(1.5)
    expect(active.setCaptions).toHaveBeenCalledWith('es')
    expect(active.retry).toHaveBeenCalledOnce()
  })

  it('stops forwarding once the controls are cleared', () => {
    const toggle = vi.fn()
    setActiveControls({ toggle } as unknown as PlaybackControls)
    setActiveControls(undefined)
    playbackControls.toggle()
    expect(toggle).not.toHaveBeenCalled()
  })
})

describe('musicExtrasControls', () => {
  it('does nothing before the shell installs a coordinator', () => {
    expect(() => {
      musicExtrasControls.markLoop()
      musicExtrasControls.cancelSleep()
    }).not.toThrow()
  })

  it('forwards sleep and loop commands', () => {
    const active: ExtrasControls = {
      setSleep: vi.fn(),
      cancelSleep: vi.fn(),
      markLoop: vi.fn(),
      setLoopPoint: vi.fn(),
      clearLoop: vi.fn(),
    }
    setActiveExtrasControls(active)
    const choice = { kind: 'track' } as never
    musicExtrasControls.setSleep(choice)
    musicExtrasControls.cancelSleep()
    musicExtrasControls.markLoop()
    musicExtrasControls.setLoopPoint('b')
    musicExtrasControls.clearLoop()
    expect(active.setSleep).toHaveBeenCalledWith(choice)
    expect(active.cancelSleep).toHaveBeenCalledOnce()
    expect(active.markLoop).toHaveBeenCalledOnce()
    expect(active.setLoopPoint).toHaveBeenCalledWith('b')
    expect(active.clearLoop).toHaveBeenCalledOnce()
  })
})
