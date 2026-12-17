// @vitest-environment happy-dom
import { choose, get, submit } from '@shared/__tests__/support/form-events'
import {
  formEnd,
  settle,
  stubFetch,
  stubNavigation,
} from '@shared/__tests__/support/form-page'
import { initOnboardingHabits } from '@user/components/onboarding-habits/script'
import { initOnboardingTaste } from '@user/components/onboarding-taste/script'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const render = (content: string) => {
  document.body.innerHTML = `
    <form data-onboarding-step data-user-id="u1" data-next="/next">
      ${content}<a data-step-skip></a>${formEnd}</form>`
}
const renderTaste = () =>
  render(`<input type="checkbox" name="interest" value="anime" />
    <input type="checkbox" name="genre" value="1" data-name="Action" />
    <p data-genre-count></p><p data-genre-names></p>`)
const renderHabits = () =>
  render(`<div data-habits>
    <input type="radio" name="frequency" value="daily" />
    <p data-habits-summary></p></div>`)

beforeEach(() => sessionStorage.clear())
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it('saves the chosen genres and keeps them over a reload', async () => {
  renderTaste()
  initOnboardingTaste()
  expect(get('[data-step-skip]').hidden).toBe(false)
  choose('[name="genre"]')
  choose('[name="interest"]')
  expect(get('[data-genre-names]').textContent).toContain('Action')
  expect(get('[data-step-skip]').hidden).toBe(true)

  renderTaste()
  initOnboardingTaste()
  expect(get<HTMLInputElement>('[name="genre"]').checked).toBe(true)

  const fetchMock = stubFetch({})
  const assign = stubNavigation()
  submit()
  await settle()
  expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toEqual({
    interests: ['anime'],
    favoriteGenres: [1],
  })
  expect(assign).toHaveBeenCalledWith('/next')
  expect(sessionStorage).toHaveLength(0)
})

it('sums up the habits', () => {
  renderHabits()
  const dispose = initOnboardingHabits()
  const empty = get('[data-habits-summary]').textContent
  choose('[name="frequency"]')
  expect(get('[data-habits-summary]').textContent).not.toBe(empty)
  expect(get('[data-step-skip]').hidden).toBe(true)
  dispose?.()
})

it('leaves the other steps alone', () => {
  renderHabits()
  expect(initOnboardingTaste()).toBeUndefined()
  renderTaste()
  expect(initOnboardingHabits()).toBeUndefined()
})
