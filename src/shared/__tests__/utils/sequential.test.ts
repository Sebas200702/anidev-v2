import { describe, expect, it } from 'vitest'
import { mapSequentially } from '@utils/sequential'

describe('mapSequentially', () => {
  it('runs tasks one at a time, in order, and returns ordered results', async () => {
    const log: string[] = []
    const results = await mapSequentially([3, 1, 2], async (item, index) => {
      log.push(`start ${item}`)
      await new Promise((resolve) => setTimeout(resolve, item))
      log.push(`end ${item}`)
      return `${index}:${item}`
    })
    expect(results).toEqual(['0:3', '1:1', '2:2'])
    expect(log).toEqual([
      'start 3',
      'end 3',
      'start 1',
      'end 1',
      'start 2',
      'end 2',
    ])
  })

  it('stops at the first rejection and never starts later items', async () => {
    const started: number[] = []
    await expect(
      mapSequentially([1, 2, 3], async (item) => {
        started.push(item)
        if (item === 2) throw new Error('boom')
        return item
      })
    ).rejects.toThrow('boom')
    expect(started).toEqual([1, 2])
  })

  it('resolves to an empty list for no items', async () => {
    expect(await mapSequentially([], async () => 1)).toEqual([])
  })
})
