import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createLayerTransition,
  type LayerTransitionState,
} from '../../components/MediaShell/layer-transition'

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
})
