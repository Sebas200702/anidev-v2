/**
 * @module domains/auth/components/auth-form/meter
 */
import { describePassword } from './helpers'

/** Redraws `PasswordMeter` for the current password. */
export const renderMeter = (form: HTMLFormElement, password: string) => {
  const meter = form.querySelector<HTMLElement>('[data-password-meter]')
  if (!meter) return
  const status = describePassword(password)
  meter.dataset.complete = String(status.isLongEnough)
  const segments = meter.querySelectorAll<HTMLElement>('[data-meter-segment]')
  for (const [index, segment] of segments.entries()) {
    segment.dataset.on = String(index < status.filled)
  }
  const note = meter.querySelector('[data-meter-note]')
  const count = meter.querySelector('[data-meter-count]')
  if (note) note.textContent = status.note
  if (count) count.textContent = status.count
}
