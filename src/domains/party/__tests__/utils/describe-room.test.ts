import {
  describeCrowd,
  describePeople,
  spaceCode,
} from '@party/utils/describe-room'
import { expect, it } from 'vitest'

it('says what the crowd does', () => {
  expect(describeCrowd(12, 'music')).toBe('12 listening')
  expect(describeCrowd(1, 'manga')).toBe('1 reading')
  expect(describeCrowd(3)).toBe('3 inside')
})

it('says who is inside', () => {
  const ari = [{ name: 'Ari' }]
  expect(describePeople(ari, 5)).toBe('Ari and 4 others are inside')
  expect(describePeople(ari, 2)).toBe('Ari and 1 other are inside')
  expect(describePeople(ari, 1)).toBe('Ari is inside')
  expect(describePeople([], 0)).toBe('Nobody is inside right now')
})

it('splits the code in two', () => {
  expect(spaceCode('K7MX4QPT')).toBe('K7MX 4QPT')
})
