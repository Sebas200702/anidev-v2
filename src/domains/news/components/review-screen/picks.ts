/**
 * Shows a picked image or entry on the page before it is saved.
 *
 * @module domains/news/components/review-screen/picks
 */
/** As many as a draft gets, and the save route takes. */
const MAX_INLINE = 4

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

const all = <T extends HTMLElement>(form: HTMLElement, of: string) => [
  ...form.querySelectorAll<T>(of),
]

const capInline = (form: HTMLElement) => {
  const boxes = all<HTMLInputElement>(form, '[name="inline"]')
  const isFull = boxes.filter((box) => box.checked).length >= MAX_INLINE
  for (const box of boxes) box.disabled = isFull && !box.checked
}

/**
 * Artwork belongs to one entry, and the server refuses another's. Confirming
 * that entry keeps the picks; another one drops them.
 */
const swapArt = (form: HTMLElement, isOwn: boolean) => {
  const art = '[name="opening"], [name="inline"]'
  const isDropped = form.dataset.artDropped === 'true'
  if (!isOwn || isDropped) {
    for (const box of all<HTMLInputElement>(form, art)) {
      box.checked = isOwn
        ? box.defaultChecked
        : box.name === 'opening' && !box.value
    }
    capInline(form)
  }
  form.dataset.artDropped = String(!isOwn)
  // Lists are read again on save.
  for (const part of all(form, '[data-art-options], [data-catalog-section]')) {
    part.hidden = !isOwn
  }
  const later = form.querySelector<HTMLElement>('[data-art-later]')
  if (later) later.hidden = isOwn
}

const swapEntry = (form: HTMLElement, input: HTMLInputElement) => {
  const slot = form.querySelector<HTMLElement>('[data-entry-slot]')
  const card = form.querySelector<HTMLTemplateElement>(
    `template[data-entry-card="${input.value}"]`
  )
  slot?.replaceChildren(...(card ? [card.content.cloneNode(true)] : []))
  const owner = form.querySelector<HTMLElement>('[data-art-entry]')
  swapArt(form, !!input.value && input.value === owner?.dataset.artEntry)
}

export const onPick = (form: HTMLElement, input: HTMLInputElement) => {
  if (input.name === 'entry') swapEntry(form, input)
  if (input.name === 'opening') swapOpening(form, input)
  if (input.name === 'inline') capInline(form)
}
