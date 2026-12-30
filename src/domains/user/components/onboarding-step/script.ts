/**
 * Client side shared by every preferences step of the onboarding.
 *
 * @module domains/user/components/onboarding-step/script
 */
import { clientText } from '@shared/i18n/translate/client'
import { pageLocale } from '@shared/i18n/client'
import { localizeHref } from '@shared/i18n/path'
import { setFormAlert } from '@components/form-alert/script'
import { isFormPending, setFormPending } from '@components/submit-button/script'
import type { Draft } from '@utils/form-draft'
import type { PreferencesUpdate } from '@user/schemas/user-preferences-write-schema'

const FAILED = 'We could not save your answers. Try again in a moment.'

/**
 * Saves the answers of a step.
 *
 * @returns Whether they are saved; an empty step has nothing to send
 */
export const savePreferences = async (
  userId: string,
  preferences: PreferencesUpdate
): Promise<boolean> => {
  if (Object.keys(preferences).length === 0) return true
  try {
    const response = await fetch(`/api/user/${userId}/preferences`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(preferences),
    })
    return response.ok
  } catch {
    return false
  }
}

/** The form of the step on the page, if any. */
export const findOnboardingForm = () =>
  document.querySelector<HTMLFormElement>('[data-onboarding-step]')

/** Offers to skip the step only while nothing is answered. */
export const setStepEmpty = (form: HTMLFormElement, isEmpty: boolean) => {
  const skip = form.querySelector<HTMLElement>('[data-step-skip]')
  if (skip) skip.hidden = !isEmpty
}

/**
 * Saves the step on Continue and opens the next one.
 *
 * @param read - Reads the answers when the form is sent
 * @param draft - Answers kept for a reload, dropped once they are saved
 */
export const bindOnboardingForm = (
  form: HTMLFormElement,
  read: () => PreferencesUpdate,
  signal: AbortSignal,
  draft?: Pick<Draft<unknown>, 'clear'>
) => {
  const onSubmit = async (event: SubmitEvent) => {
    event.preventDefault()
    if (isFormPending(form)) return
    setFormAlert(form, '')
    setFormPending(form, true)
    const isSaved = await savePreferences(form.dataset.userId ?? '', read())
    if (signal.aborted) return
    if (isSaved) {
      draft?.clear()
      window.location.assign(
        localizeHref(form.dataset.next || '/', pageLocale())
      )
      return
    }
    setFormPending(form, false)
    setFormAlert(form, clientText(FAILED))
  }
  form.addEventListener('submit', onSubmit, { signal })
  setFormPending(form, false)
  // Coming back with the browser may restore the page as it was left: busy.
  window.addEventListener('pageshow', () => setFormPending(form, false), {
    signal,
  })
}
