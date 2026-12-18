/**
 * @module domains/player/__tests__/utils/queue-end-window
 */
import {
  queueEndCountdown,
  queueEndWindowStart,
} from '@player/utils/queue-end-window'
import { describe, expect, it } from 'vitest'

const ending = { title: 'Ending', start: 1300, end: 1440 }

describe('queueEndWindowStart', () => {
  it('is the wait before the end without chapters', () => {
    expect(queueEndWindowStart(1440, 10, [])).toBe(1430)
  })

  it('is the start of an ending that runs to the end', () => {
    expect(queueEndWindowStart(1440, 10, [ending])).toBe(1300)
  })

  it('ignores an ending that stops before the end', () => {
    const mid = { title: 'Ending', start: 600, end: 700 }
    expect(queueEndWindowStart(1440, 10, [mid])).toBe(1430)
  })

  it('has no window without a wait or a duration', () => {
    expect(queueEndWindowStart(1440, 0, [ending])).toBeUndefined()
    expect(queueEndWindowStart(0, 10, [])).toBeUndefined()
  })
})

describe('queueEndCountdown', () => {
  it('counts the time left in the episode', () => {
    expect(queueEndCountdown(1435, 1440, 1430)).toEqual({
      seconds: 5,
      remaining: 0.5,
    })
  })
})
