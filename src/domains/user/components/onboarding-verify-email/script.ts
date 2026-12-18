/**
 * Client controller of `OnboardingVerifyEmail`.
 *
 * @module domains/user/components/onboarding-verify-email/script
 */
import { setFormAlert } from '@components/form-alert/script'
import { isFormPending, setFormPending } from '@components/submit-button/script'
import { clearFieldState, setFieldError } from '@components/text-field/script'
import { CODE_LENGTH, INCOMPLETE_ERROR } from './constants'
import { requestEmail, sendCode } from './request'

const RESEND_LABEL = 'Send a new code'
const SECOND_MS = 1000
const MINUTE = 60

const formatWait = (seconds: number) =>
  seconds > MINUTE ? `${Math.ceil(seconds / MINUTE)} min` : `${seconds} s`

/** Keeps the button disabled while it counts down. */
const createCountdown = (button: HTMLButtonElement, signal: AbortSignal) => {
  let timer: number | undefined
  const stop = () => window.clearInterval(timer)
  signal.addEventListener('abort', stop)
  return (seconds: number) => {
    stop()
    const end = Date.now() + seconds * SECOND_MS
    const tick = () => {
      const left = Math.ceil((end - Date.now()) / SECOND_MS)
      button.disabled = left > 0
      button.textContent =
        left > 0 ? `${RESEND_LABEL} in ${formatWait(left)}` : RESEND_LABEL
      if (left <= 0) stop()
    }
    timer = window.setInterval(tick, SECOND_MS)
    tick()
  }
}

/**
 * Wires the form that checks the code.
 *
 * @returns A disposer, or `undefined` when the page has no such form
 */
export const initVerifyEmail = (): (() => void) | undefined => {
  const form = document.querySelector<HTMLFormElement>('[data-verify-email]')
  const input = form?.querySelector<HTMLInputElement>('[name="code"]')
  const resend = form?.querySelector<HTMLButtonElement>('[data-resend]')
  if (!form || !input || !resend) return
  const controller = new AbortController()
  const { signal } = controller
  const startCountdown = createCountdown(resend, signal)
  const status = form.querySelector('[data-send-status]')

  const send = async () => {
    resend.disabled = true
    setFormAlert(form, '')
    if (status) status.textContent = ''
    const { retryAfter, error } = await requestEmail()
    if (signal.aborted) return
    if (error) setFormAlert(form, error)
    else if (status) status.textContent = 'Code sent.'
    startCountdown(retryAfter)
  }

  const onSubmit = async (event: SubmitEvent) => {
    event.preventDefault()
    if (isFormPending(form)) return
    if (input.value.length < CODE_LENGTH) {
      setFieldError(form, 'code', INCOMPLETE_ERROR)
      input.focus()
      return
    }
    setFormPending(form, true)
    const error = await sendCode(input.value)
    if (signal.aborted) return
    if (!error) {
      window.location.assign(form.dataset.next || '/')
      return
    }
    setFormPending(form, false)
    setFieldError(form, 'code', error)
    input.select()
  }

  const onInput = () => {
    input.value = input.value.replace(/\D/g, '').slice(0, CODE_LENGTH)
    clearFieldState(form, 'code')
    if (input.value.length === CODE_LENGTH) form.requestSubmit()
  }

  input.addEventListener('input', onInput, { signal })
  form.addEventListener('submit', onSubmit, { signal })
  setFormPending(form, false)
  resend.addEventListener('click', send, { signal })
  if ('sent' in form.dataset) startCountdown(Number(form.dataset.retryAfter))
  else void send()
  input.focus({ preventScroll: true })
  return () => controller.abort()
}
