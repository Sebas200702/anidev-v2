/**
 * @module shared/components/form-alert/script
 */

/** Shows `message` in the form's `FormAlert`; an empty one hides it. */
export const setFormAlert = (form: ParentNode, message: string) => {
  const text = form.querySelector('[data-form-error]')
  if (!text) return
  text.textContent = message
  text.parentElement?.toggleAttribute('hidden', message === '')
}
