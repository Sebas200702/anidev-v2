/**
 * Sends the password form.
 *
 * @module domains/settings/components/security-panel/password
 */
import { clientText } from '@shared/i18n/translate/client'
import { createMeter } from '@auth/components/auth-form/meter'
import { setFormAlert } from '@components/form-alert/script'
import { isFormPending, setFormPending } from '@components/submit-button/script'
import {
  clearFieldState,
  initPasswordToggles,
  setFieldError,
} from '@components/text-field/script'
import { toast } from '@components/toaster'

const ERRORS: Record<string, readonly [field: string, message: string]> = {
  PASSWORD_INCORRECT: ['currentPassword', 'That is not your password.'],
  PASSWORD_TOO_WEAK: ['password', 'This password is easy to guess.'],
  PASSWORD_BREACHED: [
    'password',
    'This password was leaked from another site. Choose a different one.',
  ],
}
const NOT_FRESH = 'Sign out and in again to set a password.'
const FAILED = 'We could not save your password. Try again in a moment.'

const read = (form: HTMLFormElement) => {
  const data = new FormData(form)
  const get = (name: string) => {
    const value = data.get(name)
    return typeof value === 'string' ? value : ''
  }
  return {
    hasCurrent: data.has('currentPassword'),
    currentPassword: get('currentPassword'),
    password: get('password'),
    confirmPassword: get('confirmPassword'),
    email: get('email'),
    name: '',
  }
}

type Values = ReturnType<typeof read>

const findMistake = (values: Values): [string, string] | undefined => {
  if (values.hasCurrent && !values.currentPassword) {
    return ['currentPassword', 'Enter your current password.']
  }
  if (!values.password) return ['password', 'Enter a new password.']
  if (values.password !== values.confirmPassword) {
    return ['confirmPassword', 'The passwords do not match.']
  }
}

const send = async ({ hasCurrent, currentPassword, password }: Values) => {
  try {
    const response = await fetch('/api/auth/password', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        newPassword: password,
        ...(hasCurrent && { currentPassword }),
      }),
    })
    if (response.ok) return 'OK'
    const payload = await response.json().catch(() => undefined)
    return String(payload?.code ?? '')
  } catch {
    return ''
  }
}

/** Wires the password form of the panel. */
export const bindPasswordForm = (root: HTMLElement, signal: AbortSignal) => {
  const form = root.querySelector<HTMLFormElement>('[data-password-form]')
  if (!form) return
  const updateMeter = createMeter(form, signal)

  const showError = (field: string, message: string) => {
    setFieldError(form, field, clientText(message))
    form.querySelector<HTMLElement>(`[name="${field}"]`)?.focus()
  }

  const onSubmit = async (event: SubmitEvent) => {
    event.preventDefault()
    if (isFormPending(form)) return
    setFormAlert(form, '')
    const values = read(form)
    const mistake = findMistake(values)
    if (mistake) return showError(...mistake)
    setFormPending(form, true)
    const code = await send(values)
    setFormPending(form, false)
    if (code === 'OK') {
      form.reset()
      form.closest('details')?.removeAttribute('open')
      toast({
        id: 'password',
        kind: 'success',
        title: clientText('Password saved'),
      })
      return
    }
    const known = ERRORS[code]
    if (known) showError(...known)
    else {
      const message = code === 'SESSION_NOT_FRESH' ? NOT_FRESH : FAILED
      setFormAlert(form, clientText(message))
    }
  }

  form.addEventListener(
    'input',
    (event) => {
      const { name } = event.target as HTMLInputElement
      setFormAlert(form, '')
      clearFieldState(form, name)
      if (name === 'password') updateMeter(read(form))
    },
    { signal }
  )
  form.addEventListener('submit', onSubmit, { signal })
  initPasswordToggles(form, signal)
  setFormPending(form, false)
}
