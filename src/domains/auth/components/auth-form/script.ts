/**
 * Client controller of `AuthForm`.
 *
 * @module domains/auth/components/auth-form/script
 */
import {
  clearFieldState,
  initPasswordToggles,
  setFieldError,
  setFieldValid,
} from '@components/text-field/script'
import { SUBMIT_LABELS } from './constants'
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
  const submit = form.querySelector<HTMLButtonElement>('[type="submit"]')
  const label = form.querySelector('[data-submit-label]')
  const alert = form.querySelector('[data-form-error]')
  const controller = new AbortController()
  const { signal } = controller

  const setPending = (isPending: boolean) => {
    form.setAttribute('aria-busy', String(isPending))
    if (submit) submit.disabled = isPending
    if (label) {
      label.textContent = SUBMIT_LABELS[mode][isPending ? 'busy' : 'idle']
    }
  }
  const setAlert = (message: string) => {
    if (!alert) return
    alert.textContent = message
    alert.parentElement?.toggleAttribute('hidden', message === '')
  }

  const onInput = (event: Event) => {
    const { name, value } = event.target as HTMLInputElement
    const field = fields.find((candidate) => candidate === name)
    if (!field) return
    setAlert('')
    // Only a new account earns the check: on sign-in it would read as
    // "this password is right", which nobody knows yet.
    if (mode === 'register' && isFieldValid(field, value)) {
      setFieldValid(form, field)
    } else clearFieldState(form, field)
    if (field === 'password') renderMeter(form, value)
  }

  const onSubmit = async (event: SubmitEvent) => {
    event.preventDefault()
    if (form.getAttribute('aria-busy') === 'true') return
    setAlert('')
    const values = readValues(form)
    const errors = validateAuthFields(mode, values)
    const invalid = fields.filter((name) => errors[name])
    for (const name of invalid) setFieldError(form, name, errors[name])
    if (invalid.length > 0) {
      form.querySelector<HTMLElement>(`[name="${invalid[0]}"]`)?.focus()
      return
    }
    setPending(true)
    const failure = await sendCredentials(mode, values)
    if (signal.aborted) return
    if (failure === undefined) {
      window.location.assign(form.dataset.callback || '/')
      return
    }
    setPending(false)
    setAlert(failure)
  }

  form.addEventListener('input', onInput, { signal })
  form.addEventListener('submit', onSubmit, { signal })
  initPasswordToggles(form, signal)
  return () => controller.abort()
}
