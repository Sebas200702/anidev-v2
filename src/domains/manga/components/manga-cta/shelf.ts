/**
 * Script of the {@link MangaCta} shelf.
 *
 * @module domains/manga/components/manga-cta/shelf
 * @remarks Pulling and putting back work without it; it adds the
 * announcement, the centered shelf and the scroll to the pulled volume.
 */

import { clientText } from '@shared/i18n/translate/client'

const titleOf = (input: Element | null) =>
  input?.closest<HTMLElement>('[data-shelf-item]')?.dataset.shelfItem

const bind = (form: HTMLFormElement) => {
  const row = form.querySelector('[data-shelf-row]')
  if (form.dataset.bound !== undefined || !row) return
  form.dataset.bound = ''
  row.scrollLeft = (row.scrollWidth - row.clientWidth) / 2
  const status = form.querySelector('[role="status"]')
  const announce = (message: string) => {
    if (status) status.textContent = message
  }
  let pulled: HTMLInputElement | undefined
  form.addEventListener('change', (event) => {
    const input = event.target as HTMLInputElement
    pulled = input
    announce(
      clientText('{title} is out. Pull another, or put it back.', {
        title: titleOf(input) ?? '',
      })
    )
    const spine = input.closest('label')
    const reveal = () =>
      spine?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    reveal()
    // Again once the spine has finished widening into its cover.
    spine?.addEventListener('transitionend', reveal, { once: true })
  })
  form.addEventListener('reset', () => {
    if (!pulled) return
    announce(
      clientText('{title} is back on the shelf.', {
        title: titleOf(pulled) ?? '',
      })
    )
    // "Put it back" hides with the panel: the focus returns to the spine.
    pulled.focus()
    pulled = undefined
  })
}

/** Wires every manga shelf of the page. */
export const initMangaShelf = (): void => {
  const forms = document.querySelectorAll<HTMLFormElement>('[data-manga-shelf]')
  for (const form of forms) bind(form)
}
