/**
 * Client controller of `OnboardingProfile`.
 *
 * @module domains/user/components/onboarding-profile/script
 */
import { clientText } from '@shared/i18n/translate/client'
import { pageLocale } from '@shared/i18n/client'
import { localizeHref } from '@shared/i18n/path'
import { setFormAlert } from '@components/form-alert/script'
import { isFormPending, setFormPending } from '@components/submit-button/script'
import {
  clearFieldState,
  setFieldError,
  setFieldValid,
} from '@components/text-field/script'
import { invalidateCachedShell } from '@utils/client-session'
import { createDraft, keepFormDraft } from '@utils/form-draft'
import { PROFILE_FIELDS } from './constants'
import { isAnswerValid, validateProfile } from './helpers'
import { bindImages } from './images'
import { saveProfile } from './requests'
import type { ImagePicks, ProfileIdentity } from './types'

const getToday = () => new Date().toISOString().slice(0, 10)

const readIdentity = (form: HTMLFormElement): ProfileIdentity => {
  const data = new FormData(form)
  const read = (name: string) => {
    const value = data.get(name)
    return typeof value === 'string' ? value : ''
  }
  return {
    name: read('name'),
    birthday: read('birthday'),
    gender: read('gender'),
  }
}

/**
 * Wires the profile step on the page.
 *
 * @returns A disposer, or `undefined` when the page has no such step
 */
export const initOnboardingProfile = (): (() => void) | undefined => {
  const root = document.querySelector<HTMLElement>('[data-onboarding-profile]')
  const form = root?.querySelector<HTMLFormElement>('[data-profile-form]')
  if (!root || !form) return
  const name = root.querySelector('[data-profile-name]')
  const controller = new AbortController()
  const { signal } = controller
  const picks: ImagePicks = {}
  const { userId } = root.dataset
  const pickDraft = createDraft<ImagePicks>(`${userId}:images`)
  bindImages(root, picks, pickDraft, signal)

  const onInput = (event: Event) => {
    const input = event.target as HTMLInputElement
    const field = PROFILE_FIELDS.find((candidate) => candidate === input.name)
    if (!field) return
    setFormAlert(form, '')
    if (isAnswerValid(field, input.value, getToday())) {
      setFieldValid(form, field)
    } else clearFieldState(form, field)
    if (field === 'name' && name) {
      name.textContent = input.value.trim() || clientText('Your name')
    }
  }

  const onSubmit = async (event: SubmitEvent) => {
    event.preventDefault()
    if (isFormPending(form)) return
    setFormAlert(form, '')
    const identity = readIdentity(form)
    const errors = validateProfile(identity, getToday())
    const invalid = PROFILE_FIELDS.filter((field) => errors[field])
    for (const field of invalid)
      setFieldError(form, field, clientText(errors[field] ?? ''))
    if (invalid.length > 0) {
      form.querySelector<HTMLElement>(`[name="${invalid[0]}"]`)?.focus()
      return
    }
    setFormPending(form, true)
    const failure = await saveProfile({
      userId: userId ?? '',
      hasProfile: root.dataset.hasProfile === 'true',
      identity,
      picks,
    })
    if (signal.aborted) return
    if (failure === undefined) {
      draft.clear()
      pickDraft.clear()
      invalidateCachedShell()
      window.location.assign(
        localizeHref(root.dataset.next || '/', pageLocale())
      )
      return
    }
    setFormPending(form, false)
    setFormAlert(form, clientText(failure))
  }

  form.addEventListener('input', onInput, { signal })
  form.addEventListener('submit', onSubmit, { signal })
  const draft = keepFormDraft(form, signal, userId)
  setFormPending(form, false)
  return () => controller.abort()
}
