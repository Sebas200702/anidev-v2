import { describe, expect, it } from 'vitest'
import { isFaithful } from '@news/utils/reworded'

const FROM = 'The film will not open in Japan before April 16, says Toho.'

describe('isFaithful', () => {
  it('takes the same facts in other words', () => {
    const to = 'Toho says Japan will not get the film until April 16 at least.'
    expect(isFaithful(FROM, to)).toBe(true)
  })

  it.each([
    ['another date', 'Toho says Japan will not get the film before April 17.'],
    ['a lost negation', 'Toho says Japan will get the film before April 16.'],
    ['a lost hedge', 'Toho says Japan does not get the film before April 16.'],
    ['a new name', 'Toho says Tokyo, Japan will not get it before April 16.'],
    ['a lost name', 'The studio says Japan will not get it before April 16.'],
  ])('refuses %s', (_, to) => {
    expect(isFaithful(FROM, to)).toBe(false)
  })
})
