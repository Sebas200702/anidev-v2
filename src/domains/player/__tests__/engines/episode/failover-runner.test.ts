import { createFailover } from '@player/engines/episode/failover'
import { describe, expect, it, vi } from 'vitest'
import { hlsSource } from '@player/__tests__/helpers/episode'

const sources = ['10', '40', '50'].map((id) => ({
  ...hlsSource,
  id,
  priority: Number(id),
}))

const setup = (broken: string[]) => {
  const attached: Array<[string, number]> = []
  const report = vi.fn()
  const failover = createFailover({
    getCandidates: () => sources,
    attach: async (source, startAt) => {
      attached.push([source.id, startAt])
      if (broken.includes(source.id)) throw new Error('dead')
    },
    report,
    onExhausted: () => new Error('exhausted'),
  })
  return { failover, attached, report }
}

describe('failover', () => {
  it('opens the first source when it works', async () => {
    const { failover, attached } = setup([])
    expect((await failover.open(0)).id).toBe('10')
    expect(attached).toEqual([['10', 0]])
  })

  it('silently moves to the next source, keeping the position', async () => {
    const { failover, attached, report } = setup(['10'])
    expect((await failover.open(321)).id).toBe('40')
    expect(attached).toEqual([
      ['10', 321],
      ['40', 321],
    ])
    expect(report).toHaveBeenCalledTimes(1)
  })

  it('recovers a source that dies while playing', async () => {
    const { failover, attached } = setup([])
    await failover.open(0)
    expect((await failover.recover(700)).id).toBe('40')
    expect(attached.at(-1)).toEqual(['40', 700])
  })

  it('rejects once every source failed, and retries after a reset', async () => {
    const { failover } = setup(['10', '40', '50'])
    await expect(failover.open(5)).rejects.toThrow('exhausted')
    failover.reset()
    expect(failover.getActive()?.id).toBe('10')
  })

  it('lets a manual pick win', async () => {
    const { failover } = setup([])
    failover.select('50')
    expect((await failover.open(0)).id).toBe('50')
  })
})

describe('failover on the only server of a language', () => {
  const only = [sources[0]!]
  const slow = (failures: number) => {
    let tries = 0
    const report = vi.fn()
    const failover = createFailover({
      getCandidates: () => only,
      attach: async () => {
        if (++tries <= failures) throw new Error('startup-stall')
      },
      report,
      onExhausted: () => new Error('exhausted'),
    })
    return { failover, report, tries: () => tries }
  }

  it('asks a slow one again before giving up', async () => {
    const { failover, report, tries } = slow(1)

    expect((await failover.open(0)).id).toBe('10')
    expect(tries()).toBe(2)
    expect(report).not.toHaveBeenCalled()
  })

  it('gives up after the second silence', async () => {
    const { failover, report, tries } = slow(2)

    await expect(failover.open(0)).rejects.toThrow('exhausted')
    expect(tries()).toBe(2)
    expect(report).toHaveBeenCalledOnce()
  })
})
