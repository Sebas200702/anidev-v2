/**
 * Shows a picked image or entry on the page before it is saved.
 *
 * @module domains/news/components/review-screen/picks
 */
const imageOf = (input: HTMLInputElement) => input.dataset.url ?? ''

const swapOpening = (form: HTMLElement, input: HTMLInputElement) => {
  const image = form.querySelector<HTMLImageElement>('header img:not([alt=""])')
  if (image && input.dataset.url) {
    image.removeAttribute('srcset')
    image.src = imageOf(input)
  }
  const note = form.querySelector<HTMLElement>('[data-opening-note]')
  if (note) note.hidden = !!image && !!input.value
}

/** The old entry's artwork is not the new one's: the server refuses it. */
const swapEntry = (form: HTMLElement, input: HTMLInputElement) => {
  const slot = form.querySelector<HTMLElement>('[data-entry-slot]')
  const card = form.querySelector<HTMLTemplateElement>(
    `template[data-entry-card="${input.value}"]`
  )
  slot?.replaceChildren(...(card ? [card.content.cloneNode(true)] : []))
  const art = '[name="opening"], [name="inline"]'
  for (const box of form.querySelectorAll<HTMLInputElement>(art)) {
    box.checked = box.name === 'opening' && !box.value
  }
  const tools = '[data-art-options]'
  for (const list of form.querySelectorAll<HTMLElement>(tools)) {
    list.hidden = true
  }
  const later = form.querySelector<HTMLElement>('[data-art-later]')
  if (later) later.hidden = false
}

export const onPick = (form: HTMLElement, input: HTMLInputElement) => {
  if (input.name === 'entry') swapEntry(form, input)
  if (input.name === 'opening') swapOpening(form, input)
  if (input.name !== 'inline') return
  const boxes = [...form.querySelectorAll<HTMLInputElement>('[name="inline"]')]
  const isFull = boxes.filter((box) => box.checked).length >= 2
  for (const box of boxes) box.disabled = isFull && !box.checked
}
