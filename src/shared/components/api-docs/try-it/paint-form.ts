/**
 * Paints the live state of one Try-it form: URL preview, submit button,
 * missing-parameter hint and the result's busy flag.
 *
 * @module shared/components/api-docs/try-it/paint-form
 */
import { clientText } from '@shared/i18n/translate/client'
import {
  MISSING_SELECTOR,
  PREVIEW_SELECTOR,
  RESULT_SELECTOR,
  SUBMIT_SELECTOR,
  type FormState,
} from './form-state'

/** Reflects `state` and the pending flag into the form's DOM. */
export const paintForm = (
  form: HTMLFormElement,
  state: FormState,
  isPending: boolean
): void => {
  const preview = form.querySelector<HTMLElement>(PREVIEW_SELECTOR)
  if (preview) preview.textContent = state.requestPath

  const submit = form.querySelector<HTMLButtonElement>(SUBMIT_SELECTOR)
  if (submit) {
    submit.disabled = state.missing.length > 0 || isPending
    submit.textContent = isPending
      ? clientText('Sending...')
      : clientText('Send request')
  }

  const missing = form.querySelector<HTMLElement>(MISSING_SELECTOR)
  if (missing) {
    missing.hidden = state.missing.length === 0
    missing.textContent =
      state.missing.length > 0
        ? clientText('Fill in {names} first.', {
            names: state.missing.join(', '),
          })
        : ''
  }

  const result = form.querySelector<HTMLElement>(RESULT_SELECTOR)
  if (result) result.setAttribute('aria-busy', String(isPending))
}
