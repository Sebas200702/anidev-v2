/**
 * Client controller of `OnboardingHabits`.
 *
 * @module domains/user/components/onboarding-habits/script
 */
import {
  bindOnboardingForm,
  findOnboardingForm,
  setStepEmpty,
} from '@user/components/onboarding-step/script'
import { keepFormDraft } from '@utils/form-draft'
import { describeHabits } from './helpers'
import type { Habits } from './types'

/** Only answered questions are in the form data. */
const readHabits = (form: HTMLFormElement) =>
  Object.fromEntries(new FormData(form)) as Habits

/**
 * Wires the habits step on the page.
 *
 * @returns A disposer, or `undefined` when the page has no such step
 */
export const initOnboardingHabits = (): (() => void) | undefined => {
  const form = findOnboardingForm()
  if (!form?.querySelector('[data-habits]')) return
  const controller = new AbortController()
  const { signal } = controller

  const update = () => {
    const habits = readHabits(form)
    const summary = form.querySelector('[data-habits-summary]')
    if (summary) summary.textContent = describeHabits(habits)
    setStepEmpty(form, Object.keys(habits).length === 0)
  }

  form.addEventListener('change', update, { signal })
  const draft = keepFormDraft(form, signal, form.dataset.userId)
  bindOnboardingForm(form, () => readHabits(form), signal, draft)
  // The browser may restore answers the server did not check.
  update()
  return () => controller.abort()
}
