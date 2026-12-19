import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createLayerTransition,
  FADE_OUT_MS,
  LEAVE_TIMEOUT_MS,
  type LayerTransitionState,
} from '@player/components/MediaShell/layer-transition'

describe('layer transition', () => {
  let seen: LayerTransitionState[]
  beforeEach(() => {
    vi.useFakeTimers()
    seen = []
  })
  afterEach(() => vi.useRealTimers())

  const make = (initial: 'docked' | 'mini' | 'hidden', reduced = false) =>
    createLayerTransition({
      initial,
      isReducedMotion: () => reduced,
      onChange: (state) => seen.push(state),
    })

  it('docked -> mini runs fading-out, snapping, fading-in, steady', () => {
    const machine = make('docked')
    machine.request('mini')
    vi.advanceTimersByTime(1000)
    expect(seen.map((s) => s.phase)).toEqual([
      'fading-out',
      'snapping',
      'fading-in',
      'steady',
    ])
    expect(machine.state()).toEqual({ shown: 'mini', phase: 'steady' })
  })

  it('changes the shown mode only while snapping (invisible)', () => {
    const machine = make('docked')
    machine.request('mini')
    vi.advanceTimersByTime(1000)
    expect(seen.map((s) => s.shown)).toEqual(['docked', 'mini', 'mini', 'mini'])
    expect(machine.state().shown).toBe('mini')
  })

  it('a flip back mid fade-out never changes the shown mode', () => {
    const machine = make('docked')
    machine.request('mini')
    vi.advanceTimersByTime(50)
    machine.request('docked')
    vi.advanceTimersByTime(1000)
    expect(seen.every((s) => s.shown === 'docked')).toBe(true)
    expect(machine.state()).toEqual({ shown: 'docked', phase: 'steady' })
  })

  it('rapid flips end in the last requested mode, after the dwell', () => {
    const machine = make('docked')
    machine.request('mini')
    vi.advanceTimersByTime(400)
    machine.request('docked')
    machine.request('mini')
    machine.request('docked')
    vi.advanceTimersByTime(1500)
    expect(machine.state()).toEqual({ shown: 'docked', phase: 'steady' })
  })

  it('defers a new transition until the minimum dwell has passed', () => {
    const machine = make('docked')
    machine.request('mini')
    vi.advanceTimersByTime(400)
    seen.length = 0
    machine.request('docked')
    vi.advanceTimersByTime(100)
    expect(seen).toEqual([])
    vi.advanceTimersByTime(1000)
    expect(machine.state()).toEqual({ shown: 'docked', phase: 'steady' })
  })

  it('swaps instantly under reduced motion', () => {
    const machine = make('docked', true)
    machine.request('mini')
    expect(machine.state()).toEqual({ shown: 'mini', phase: 'steady' })
    expect(seen.map((s) => s.phase)).toEqual(['steady'])
  })

  it('hides instantly and fades in when coming back from hidden', () => {
    const machine = make('mini')
    machine.request('hidden')
    expect(machine.state()).toEqual({ shown: 'hidden', phase: 'steady' })
    vi.advanceTimersByTime(300)
    machine.request('docked')
    vi.advanceTimersByTime(1000)
    expect(seen.map((s) => s.phase).slice(-3)).toEqual([
      'snapping',
      'fading-in',
      'steady',
    ])
    expect(machine.state()).toEqual({ shown: 'docked', phase: 'steady' })
  })

  it('dispose stops pending timers', () => {
    const machine = make('docked')
    machine.request('mini')
    machine.dispose()
    seen.length = 0
    vi.advanceTimersByTime(1000)
    expect(seen).toEqual([])
  })
  describe('leave (route swap)', () => {
    it('starts fading out at once from a docked layer, ignoring the dwell', () => {
      const machine = make('docked')
      machine.leave()
      expect(machine.state()).toEqual({ shown: 'docked', phase: 'fading-out' })
    })

    it('stays invisible after the fade-out until the new mode arrives', () => {
      const machine = make('docked')
      machine.leave()
      vi.advanceTimersByTime(FADE_OUT_MS + 10)
      expect(machine.state()).toEqual({ shown: 'docked', phase: 'snapping' })
      machine.request('mini')
      expect(machine.state()).toEqual({ shown: 'mini', phase: 'snapping' })
      vi.advanceTimersByTime(1000)
      expect(machine.state()).toEqual({ shown: 'mini', phase: 'steady' })
    })

    it('mode arriving mid fade-out snaps right after it, no dwell', () => {
      const machine = make('docked')
      machine.leave()
      machine.request('mini')
      vi.advanceTimersByTime(FADE_OUT_MS + 1)
      expect(machine.state()).toEqual({ shown: 'mini', phase: 'snapping' })
    })

    it('fades back in if no new page arrives (aborted navigation)', () => {
      const machine = make('docked')
      machine.leave()
      vi.advanceTimersByTime(LEAVE_TIMEOUT_MS + 1000)
      expect(machine.state()).toEqual({ shown: 'docked', phase: 'steady' })
    })

    it('leaves a mini or hidden layer alone', () => {
      const mini = make('mini')
      mini.leave()
      expect(mini.state().phase).toBe('steady')
      const hidden = make('hidden')
      hidden.leave()
      expect(hidden.state().phase).toBe('steady')
    })
  })
})
