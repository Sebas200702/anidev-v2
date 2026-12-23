import { joinNames } from '@party/utils/join-names'
import { expect, it } from 'vitest'

it('says a list of names', () => {
  expect(joinNames([])).toBe('Only the host')
  expect(joinNames(['Ari'])).toBe('Ari')
  expect(joinNames(['Ari', 'Mika', 'Noa'])).toBe('Ari, Mika and Noa')
  expect(joinNames(['Ari', 'Mika', 'Noa', 'Kenji'])).toBe(
    'Ari, Mika and 2 more'
  )
})
