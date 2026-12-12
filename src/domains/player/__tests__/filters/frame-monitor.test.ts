import { describe, expect, it, vi } from 'vitest'
import { createFrameMonitor } from '@player/filters/frame-monitor'

const feed = (monitor: { record(ms: number): void }, ms: number, n: number) => {
  for (let i = 0; i < n; i++) monitor.record(ms)
}

describe('createFrameMonitor', () => {
  it('reports the average frame time', () => {
    const monitor = createFrameMonitor({ intervalMs: 42, window: 4 })
    feed(monitor, 4, 4)
    expect(monitor.average()).toBe(4)
  })

  it('stays quiet while frames fit the budget', () => {
    const onSlow = vi.fn()
    const monitor = createFrameMonitor({ intervalMs: 42, window: 4, onSlow })
    feed(monitor, 10, 12)
    expect(onSlow).not.toHaveBeenCalled()
  })

  it('warns once per slow window', () => {
    const onSlow = vi.fn()
    const monitor = createFrameMonitor({ intervalMs: 42, window: 4, onSlow })
    feed(monitor, 40, 8)
    expect(onSlow).toHaveBeenCalledTimes(2)
  })

  it('auto-disables only when the user allowed it', () => {
    const onDisable = vi.fn()
    const allowed = createFrameMonitor({
      intervalMs: 42,
      window: 2,
      autoDisable: true,
      slowWindows: 2,
      onDisable,
    })
    feed(allowed, 40, 4)
    expect(onDisable).toHaveBeenCalledTimes(1)

    const denied = vi.fn()
    const blocked = createFrameMonitor({
      intervalMs: 42,
      window: 2,
      autoDisable: false,
      slowWindows: 2,
      onDisable: denied,
    })
    feed(blocked, 40, 10)
    expect(denied).not.toHaveBeenCalled()
  })

  it('resets the slow streak when a window is healthy', () => {
    const onDisable = vi.fn()
    const monitor = createFrameMonitor({
      intervalMs: 42,
      window: 2,
      autoDisable: true,
      slowWindows: 2,
      onDisable,
    })
    feed(monitor, 40, 2)
    feed(monitor, 5, 2)
    feed(monitor, 40, 2)
    expect(onDisable).not.toHaveBeenCalled()
  })
})
