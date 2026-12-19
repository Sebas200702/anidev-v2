import { describe, expect, it, vi } from 'vitest'
import { createFrameLoop } from '@player/filters/frame-loop'
import { FakeVideoClock } from '@player/__tests__/helpers/frame-clock'

describe('createFrameLoop', () => {
  it('renders once per presented frame', () => {
    const clock = new FakeVideoClock()
    const render = vi.fn()
    const loop = createFrameLoop({ clock, render })
    loop.start()
    clock.tick(0)
    clock.tick(0.042)
    expect(render).toHaveBeenCalledTimes(2)
  })

  it('does not render before start or after stop', () => {
    const clock = new FakeVideoClock()
    const render = vi.fn()
    const loop = createFrameLoop({ clock, render })
    clock.tick(0)
    loop.start()
    loop.stop()
    clock.tick(0.04)
    expect(render).not.toHaveBeenCalled()
    expect(clock.pending).toBe(0)
  })

  it('start twice keeps a single pending callback', () => {
    const clock = new FakeVideoClock()
    const loop = createFrameLoop({ clock, render: vi.fn() })
    loop.start()
    loop.start()
    expect(clock.pending).toBe(1)
  })

  it('reports the measured render time to the observer', () => {
    const clock = new FakeVideoClock()
    const durations: number[] = []
    const now = vi.fn().mockReturnValueOnce(10).mockReturnValueOnce(14)
    const loop = createFrameLoop({
      clock,
      render: vi.fn(),
      now,
      onFrame: (ms) => durations.push(ms),
    })
    loop.start()
    clock.tick(0)
    expect(durations).toEqual([4])
  })

  it('drops frames while the GPU is busy, then draws the newest one', async () => {
    const clock = new FakeVideoClock()
    let finish = () => {}
    const render = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve
        })
    )
    const onFrame = vi.fn()
    const loop = createFrameLoop({ clock, render, onFrame })
    loop.start()
    clock.tick(0)
    clock.tick(1)
    clock.tick(2)
    expect(render).toHaveBeenCalledTimes(1)
    expect(onFrame).not.toHaveBeenCalled()
    finish()
    await Promise.resolve()
    expect(onFrame).toHaveBeenCalledTimes(1)
    expect(render).toHaveBeenLastCalledWith(2)
    expect(render).toHaveBeenCalledTimes(2)
  })

  it('stays stopped when render stops the loop itself', () => {
    const clock = new FakeVideoClock()
    const loop = createFrameLoop({ clock, render: () => loop.stop() })
    loop.start()
    clock.tick(0)
    expect(clock.pending).toBe(0)
  })

  it('renders again on demand, for example after a settings change', () => {
    const clock = new FakeVideoClock()
    const render = vi.fn()
    const loop = createFrameLoop({ clock, render })
    loop.start()
    loop.renderNow()
    expect(render).toHaveBeenCalledTimes(1)
  })
})
