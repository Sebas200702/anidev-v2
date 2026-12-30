/**
 * Client helpers of `TextField`: its states and the password button.
 *
 * @module shared/components/text-field/script
 */
import { clientText } from '@shared/i18n/translate/client'

const setState = (
  root: ParentNode,
  name: string,
  state: 'idle' | 'valid' | 'error',
  message = ''
) => {
  const field = root.querySelector<HTMLElement>(`[data-field="${name}"]`)
  if (!field) return
  field.dataset.state = state
  const input = field.querySelector('input')
  if (state === 'error') input?.setAttribute('aria-invalid', 'true')
  else input?.removeAttribute('aria-invalid')
  const text = field.querySelector('[data-field-error]')
  if (text) text.textContent = message
}

/** Marks a field as wrong and says why. */
export const setFieldError = (root: ParentNode, name: string, message = '') =>
  setState(root, name, 'error', message)

/** Marks a field as correct (check icon). */
export const setFieldValid = (root: ParentNode, name: string) =>
  setState(root, name, 'valid')

/** Returns a field to its neutral look. */
export const clearFieldState = (root: ParentNode, name: string) =>
  setState(root, name, 'idle')

/**
 * Wires the show/hide buttons inside a form.
 *
 * @param root - Form that holds the password fields
 * @param signal - Removes the listeners when aborted
 */
export const initPasswordToggles = (root: HTMLElement, signal: AbortSignal) => {
  for (const button of root.querySelectorAll('[data-password-toggle]')) {
    button.addEventListener(
      'click',
      () => {
        const input = button.parentElement?.querySelector('input')
        if (!input) return
        const isShown = input.type === 'text'
        input.type = isShown ? 'password' : 'text'
        button.setAttribute('aria-pressed', String(!isShown))
        button.setAttribute(
          'aria-label',
          isShown ? clientText('Show password') : clientText('Hide password')
        )
      },
      { signal }
    )
  }
}
