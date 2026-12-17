import { expect, it } from 'vitest'
import { describeHabits } from '@user/components/onboarding-habits/helpers'

it('sums up the habits that are answered', () => {
  expect(describeHabits({})).toBe('')
  expect(describeHabits({ fanaticLevel: 'high' })).toBe('Superfan')
  expect(
    describeHabits({
      frequency: 'weekly',
      fanaticLevel: 'low',
      preferredFormat: 'tv',
    })
  ).toBe('Watches weekly · Casual fan · TV series')
})
