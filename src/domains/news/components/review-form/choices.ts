/**
 * Limits of the artwork and entry choices.
 *
 * @module domains/news/components/review-form/choices
 */
import { toast } from '@components/toaster'

const MAX_INLINE = 2

/** Another entry has other images; two go between paragraphs at most. */
export const onChoice = (form: HTMLFormElement, input: HTMLInputElement) => {
  if (input.name === 'entry') {
    const art = form.querySelector<HTMLFieldSetElement>('[data-artwork]')
    if (art) {
      for (const box of art.querySelectorAll('input')) box.checked = false
      art.disabled = true
    }
  }
  if (input.name !== 'inline' || !input.checked) return
  const chosen = form.querySelectorAll('[name="inline"]:checked')
  if (chosen.length <= MAX_INLINE) return
  input.checked = false
  toast({ kind: 'info', title: 'Two images between paragraphs at most' })
}
