import { runShortcut } from '@player/engines/episode/shortcuts/run'
import type { ShortcutContext } from '@player/engines/episode/shortcuts/run'
import { describe, expect, it, vi } from 'vitest'

const context = (override: Partial<ShortcutContext> = {}) => ({
  position: 100,
  duration: 1000,
  volume: 0.5,
  rate: 1,
  subtitleLanguage: null,
  defaultSubtitle: 'es',
  toggle: vi.fn(),
  seek: vi.fn(),
  setVolume: vi.fn(),
  setRate: vi.fn(),
  toggleMute: vi.fn(),
  toggleFullscreen: vi.fn(),
  togglePip: vi.fn(),
  selectSubtitle: vi.fn(),
  goNext: vi.fn(),
  goPrevious: vi.fn(),
  ...override,
})

describe('runShortcut', () => {
  it('seeks relative, clamped to the episode', () => {
    const ctx = context({ position: 3 })
    runShortcut({ type: 'seek-by', seconds: -10 }, ctx)
    expect(ctx.seek).toHaveBeenLastCalledWith(0)
    runShortcut(
      { type: 'seek-by', seconds: 5000 },
      context({ ...ctx, seek: ctx.seek })
    )
    expect(ctx.seek).toHaveBeenLastCalledWith(1000)
  })

  it('jumps to a percentage of the duration', () => {
    const ctx = context()
    runShortcut({ type: 'seek-percent', percent: 30 }, ctx)
    expect(ctx.seek).toHaveBeenCalledWith(300)
  })

  it('moves the volume and speed one step, clamped', () => {
    const ctx = context({ volume: 0.98, rate: 2 })
    runShortcut({ type: 'volume-by', delta: 0.05 }, ctx)
    expect(ctx.setVolume).toHaveBeenCalledWith(1)
    runShortcut({ type: 'rate-by', direction: 1 }, ctx)
    expect(ctx.setRate).toHaveBeenCalledWith(2)
    runShortcut({ type: 'rate-by', direction: -1 }, ctx)
    expect(ctx.setRate).toHaveBeenLastCalledWith(1.75)
  })

  it('skips only inside a skippable segment', () => {
    const outside = context()
    runShortcut({ type: 'skip' }, outside)
    expect(outside.seek).not.toHaveBeenCalled()
    const inside = context({ segmentEnd: 96 })
    runShortcut({ type: 'skip' }, inside)
    expect(inside.seek).toHaveBeenCalledWith(96)
  })

  it('toggles subtitles between none and the default track', () => {
    const off = context()
    runShortcut({ type: 'subtitles' }, off)
    expect(off.selectSubtitle).toHaveBeenCalledWith('es')
    const on = context({ subtitleLanguage: 'es' })
    runShortcut({ type: 'subtitles' }, on)
    expect(on.selectSubtitle).toHaveBeenCalledWith(null)
  })
})
