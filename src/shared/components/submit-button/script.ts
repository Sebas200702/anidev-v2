/**
 * @module shared/components/submit-button/script
 */

/** Whether the form is waiting for a response. */
export const isFormPending = (form: HTMLFormElement): boolean =>
  form.getAttribute('aria-busy') === 'true'

/** Marks the form busy and blocks its submit button, or releases both. */
export const setFormPending = (form: HTMLFormElement, isPending: boolean) => {
  form.setAttribute('aria-busy', String(isPending))
  const submit = form.querySelector<HTMLButtonElement>('[type="submit"]')
  if (submit) submit.disabled = isPending
}
