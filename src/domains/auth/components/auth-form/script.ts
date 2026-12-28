/**
 * Client controller of `AuthForm`.
 *
 * @module domains/auth/components/auth-form/script
 */
import { clientText } from '@shared/i18n/translate/client'
import { setFormAlert } from '@components/form-alert/script'
import { isFormPending, setFormPending } from '@components/submit-button/script'
import {
  clearFieldState,
  initPasswordToggles,
  setFieldError,
  setFieldValid,
} from '@components/text-field/script'
import { pageLocale } from '@shared/i18n/client'
import { localizeHref } from '@shared/i18n/path'
import { keepFormDraft } from '@utils/form-draft'
import { getFieldNames, isFieldValid, validateAuthFields } from './helpers'
import { createMeter } from './meter'
import { sendCredentials } from './request'
import type { AuthFieldName, AuthMode, AuthValues } from './types'

const readValues = (form: HTMLFormElement): AuthValues => {
  const data = new FormData(form)
  const read = (name: AuthFieldName) => {
    const value = data.get(name)
    return typeof value === 'string' ? value : ''
  }
  return {
    name: read('name').trim(),
    email: read('email').trim(),
    password: read('password'),
    confirmPassword: read('confirmPassword'),
  }
}

/**
 * Wires the credential form on the page.
 *
 * @returns A disposer, or `undefined` when the page has no form
 */
export const initAuthForm = (): (() => void) | undefined => {
  const form = document.querySelector<HTMLFormElement>('[data-auth-form]')
  if (!form) return
  const mode = form.dataset.authForm as AuthMode
  const fields = getFieldNames(mode)
  const controller = new AbortController()
  const { signal } = controller
  const updateMeter =
    mode === 'register' ? createMeter(form, signal) : undefined

  const onInput = (event: Event) => {
    const { name } = event.target as HTMLInputElement
    const values = readValues(form)
    const field = fields.find((candidate) => candidate === name)
    if (!field) return
    setFormAlert(form, '')
    // Only a new account earns the check: on sign-in it would read as
    // "this password is right", which nobody knows yet.
    // The password waits for the meter.
    const isChecked = mode === 'register' && field !== 'password'
    if (isChecked && isFieldValid(mode, field, values)) {
      setFieldValid(form, field)
    } else clearFieldState(form, field)
    if (field !== 'password' || mode === 'login') return
    updateMeter?.(values)
    // It may match, or stop matching, what was typed below.
    if (isFieldValid(mode, 'confirmPassword', values)) {
      setFieldValid(form, 'confirmPassword')
    } else clearFieldState(form, 'confirmPassword')
  }

  // A typo in the repeated password is worth a warning before sending.
  const onLeave = (event: FocusEvent) => {
    const { name, value } = event.target as HTMLInputElement
    if (name !== 'confirmPassword' || value === '') return
    const error = validateAuthFields(mode, readValues(form)).confirmPassword
    if (error) setFieldError(form, name, clientText(error))
  }

  const onSubmit = async (event: SubmitEvent) => {
    event.preventDefault()
    if (isFormPending(form)) return
    setFormAlert(form, '')
    const values = readValues(form)
    const errors = validateAuthFields(mode, values)
    const invalid = fields.filter((name) => errors[name])
    for (const name of invalid)
      setFieldError(form, name, clientText(errors[name] ?? ''))
    if (invalid.length > 0) {
      form.querySelector<HTMLElement>(`[name="${invalid[0]}"]`)?.focus()
      return
    }
    // A rating still in flight would repaint the field the server rejects.
    updateMeter?.cancel()
    setFormPending(form, true)
    const failure = await sendCredentials(mode, values)
    if (signal.aborted) return
    if (failure === undefined) {
      draft.clear()
      window.location.assign(
        localizeHref(form.dataset.next || '/', pageLocale())
      )
      return
    }
    setFormPending(form, false)
    if (!failure.field) {
      setFormAlert(form, clientText(failure.message))
      return
    }
    setFieldError(form, failure.field, clientText(failure.message))
    form.querySelector<HTMLElement>(`[name="${failure.field}"]`)?.focus()
  }

  form.addEventListener('input', onInput, { signal })
  form.addEventListener('focusout', onLeave, { signal })
  form.addEventListener('submit', onSubmit, { signal })
  const draft = keepFormDraft(form, signal)
  setFormPending(form, false)
  initPasswordToggles(form, signal)
  return () => controller.abort()
}
