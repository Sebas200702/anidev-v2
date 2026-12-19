/**
 * Tests for {@link createConcurrencyLimiter}.
 */
import { describe, expect, it } from 'vitest'
import { createConcurrencyLimiter } from '@media/utils/image/concurrency-limit'

describe('createConcurrencyLimiter', () => {
  it('never runs more than the limit at once and keeps FIFO order', async () => {
    const run = createConcurrencyLimiter(2)
    let active = 0
    let peak = 0
    const order: number[] = []

    const task = (id: number) =>
      run(async () => {
        active += 1
        peak = Math.max(peak, active)
        order.push(id)
        await new Promise((r) => setTimeout(r, 5))
        active -= 1
        return id
      })

    const results = await Promise.all([1, 2, 3, 4, 5].map(task))

    expect(results).toEqual([1, 2, 3, 4, 5])
    expect(peak).toBe(2)
    expect(order).toEqual([1, 2, 3, 4, 5])
  })

  it('releases its slot when a task throws', async () => {
    const run = createConcurrencyLimiter(1)
    await expect(
      run(async () => {
        throw new Error('boom')
      })
    ).rejects.toThrow('boom')
    await expect(run(async () => 'ok')).resolves.toBe('ok')
  })
})

describe('createConcurrencyLimiter depth', () => {
  it('reports active and pending tasks', async () => {
    const run = createConcurrencyLimiter(1)
    let release!: () => void
    const gate = new Promise<void>((r) => {
      release = r
    })

    const first = run(() => gate)
    const second = run(async () => 2)
    const third = run(async () => 3)
    await Promise.resolve()

    expect(run.active()).toBe(1)
    expect(run.pending()).toBe(2)

    release()
    await Promise.all([first, second, third])
    expect(run.active()).toBe(0)
    expect(run.pending()).toBe(0)
  })
})

describe('small lane', () => {
  it('is independent from the main lane', async () => {
    const { runOptimization, runSmallOptimization } = await import(
      '@media/utils/image/concurrency-limit'
    )
    expect(runSmallOptimization).not.toBe(runOptimization)
    let release!: () => void
    const gate = new Promise<void>((r) => {
      release = r
    })
    const held = Array.from({ length: 6 }, () => runOptimization(() => gate))
    await Promise.resolve()
    await expect(runSmallOptimization(async () => 'tiny')).resolves.toBe('tiny')
    release()
    await Promise.all(held)
  })
})
