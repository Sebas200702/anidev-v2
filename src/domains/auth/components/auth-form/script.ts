/**
 * Client controller of `AuthForm`.
 *
 * @module domains/auth/components/auth-form/script
 */
import { setFormAlert } from '@components/form-alert/script'
import { isFormPending, setFormPending } from '@components/submit-button/script'
import {
  clearFieldState,
  initPasswordToggles,
  setFieldError,
  setFieldValid,
} from '@components/text-field/script'
import { getFieldNames, isFieldValid, validateAuthFields } from './helpers'
import { renderMeter } from './meter'
import { sendCredentials } from './request'
import type { AuthFieldName, AuthMode, AuthValues } from './types'

const readValues = (form: HTMLFormElement): AuthValues => {
  const data = new FormData(form)
  const read = (name: AuthFieldName) => String(data.get(name) ?? '')
  return {
    name: read('name').trim(),
    email: read('email').trim(),
    password: read('password'),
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

  const onInput = (event: Event) => {
    const { name, value } = event.target as HTMLInputElement
    const field = fields.find((candidate) => candidate === name)
    if (!field) return
    setFormAlert(form, '')
    // Only a new account earns the check: on sign-in it would read as
    // "this password is right", which nobody knows yet.
    if (mode === 'register' && isFieldValid(field, value)) {
      setFieldValid(form, field)
    } else clearFieldState(form, field)
    if (field === 'password') renderMeter(form, value)
  }

  const onSubmit = async (event: SubmitEvent) => {
    event.preventDefault()
    if (isFormPending(form)) return
    setFormAlert(form, '')
    const values = readValues(form)
    const errors = validateAuthFields(mode, values)
    const invalid = fields.filter((name) => errors[name])
    for (const name of invalid) setFieldError(form, name, errors[name])
    if (invalid.length > 0) {
      form.querySelector<HTMLElement>(`[name="${invalid[0]}"]`)?.focus()
      return
    }
    setFormPending(form, true)
    const failure = await sendCredentials(mode, values)
    if (signal.aborted) return
    if (failure === undefined) {
      window.location.assign(form.dataset.next || '/')
      return
    }
    setFormPending(form, false)
    setFormAlert(form, failure)
  }

  form.addEventListener('input', onInput, { signal })
  form.addEventListener('submit', onSubmit, { signal })
  initPasswordToggles(form, signal)
  return () => controller.abort()
}
