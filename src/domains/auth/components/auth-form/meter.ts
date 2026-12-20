/**
 * @module domains/auth/components/auth-form/meter
 */
import { PASSWORD_MIN_LENGTH } from '@auth/constants'
import { setFieldValid } from '@components/text-field/script'
import { describePassword } from './helpers'
import { requestStrength } from './request'
import type { AuthValues, PasswordStatus } from './types'

/** Pause in the typing before the server is asked. */
const DEBOUNCE_MS = 250

const draw = (form: HTMLFormElement, status: PasswordStatus) => {
  const meter = form.querySelector<HTMLElement>('[data-password-meter]')
  if (!meter) return
  meter.dataset.complete = String(status.isStrong)
  const segments = meter.querySelectorAll<HTMLElement>('[data-meter-segment]')
  for (const [index, segment] of segments.entries()) {
    segment.dataset.on = String(index < status.filled)
  }
  const label = meter.querySelector('[data-meter-label]')
  const note = meter.querySelector('[data-meter-note]')
  if (label) label.textContent = status.label
  if (note) note.textContent = status.note
}

/**
 * Wires the strength meter of a new password.
 *
 * @returns A function to call with the form values each time they change; its
 * `cancel` drops the pending check (a sent form must not be repainted by it)
 */
export const createMeter = (form: HTMLFormElement, signal: AbortSignal) => {
  let pending: AbortController | undefined
  let timer: number | undefined
  const cancel = () => {
    window.clearTimeout(timer)
    pending?.abort()
  }
  signal.addEventListener('abort', cancel)

  const update = (values: AuthValues) => {
    const { password } = values
    cancel()
    draw(form, describePassword(password))
    if (password.length < PASSWORD_MIN_LENGTH) return
    const request = new AbortController()
    pending = request
    timer = window.setTimeout(async () => {
      const strength = await requestStrength(values, request.signal)
      if (request.signal.aborted) return
      if (!strength) {
        // Not rated: the rules are applied when the account is created.
        draw(form, { ...describePassword(password), note: '' })
        return
      }
      draw(form, describePassword(password, strength))
      if (strength.isStrong) setFieldValid(form, 'password')
    }, DEBOUNCE_MS)
  }

  return Object.assign(update, { cancel })
}
