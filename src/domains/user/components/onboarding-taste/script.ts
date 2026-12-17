/**
 * Client controller of `OnboardingTaste`.
 *
 * @module domains/user/components/onboarding-taste/script
 */
import {
  bindOnboardingForm,
  findOnboardingForm,
  setStepEmpty,
} from '@user/components/onboarding-step/script'
import { USER_INTERESTS } from '@user/constants'
import { keepFormDraft } from '@utils/form-draft'
import { describeGenres } from './helpers'

const readAnswers = (form: HTMLFormElement) => {
  const data = new FormData(form)
  const interests = data.getAll('interest')
  return {
    interests: USER_INTERESTS.filter((value) => interests.includes(value)),
    favoriteGenres: data.getAll('genre').map(Number),
  }
}

/**
 * Wires the taste step on the page.
 *
 * @returns A disposer, or `undefined` when the page has no such step
 */
export const initOnboardingTaste = (): (() => void) | undefined => {
  const form = findOnboardingForm()
  const count = form?.querySelector('[data-genre-count]')
  const names = form?.querySelector('[data-genre-names]')
  if (!form || !count || !names) return
  const controller = new AbortController()
  const { signal } = controller

  const update = () => {
    const tiles = [
      ...form.querySelectorAll<HTMLInputElement>('[name="genre"]:checked'),
    ]
    const summary = describeGenres(
      tiles.map(({ dataset }) => dataset.name ?? '')
    )
    count.textContent = summary.count
    names.textContent = summary.names
    names.toggleAttribute('data-empty', tiles.length === 0)
    const { interests, favoriteGenres } = readAnswers(form)
    setStepEmpty(form, interests.length + favoriteGenres.length === 0)
  }

  form.addEventListener('change', update, { signal })
  const draft = keepFormDraft(form, signal, form.dataset.userId)
  bindOnboardingForm(form, () => readAnswers(form), signal, draft)
  // The browser may restore boxes the server did not check.
  update()
  return () => controller.abort()
}
