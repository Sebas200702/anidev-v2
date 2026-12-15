/**
 * The phone queue peek: the next item and the count, opening the drawer.
 *
 * @module domains/player/__tests__/components/queue-peek
 */
import { getPeekData, getPeekKicker } from '@player/components/QueueColumn/peek'
import { describe, expect, it } from 'vitest'

const row = (uid: string) => ({
  uid,
  title: uid,
  label: 'EP',
  kind: 'episode' as const,
})

describe('getPeekData', () => {
  it('takes the first upcoming row and counts them all', () => {
    expect(getPeekData([row('a'), row('b')])).toEqual({
      next: row('a'),
      count: 2,
    })
  })

  it('has no next row when nothing follows', () => {
    expect(getPeekData([])).toEqual({ next: undefined, count: 0 })
  })
})

describe('getPeekKicker', () => {
  it.each([
    [21, 'Up next · 21'],
    [0, 'Queue'],
  ])('%i upcoming reads "%s"', (count, kicker) => {
    expect(getPeekKicker(count)).toBe(kicker)
  })
})
