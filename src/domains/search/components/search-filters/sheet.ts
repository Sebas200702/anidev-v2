/**
 * Keeps the phone filter sheet from outliving a resize to the sidebar.
 *
 * @module domains/search/components/search-filters/sheet
 * @remarks
 * From `md` the sheet's `<dialog>` is shown closed, as the sidebar; a sheet
 * left open (top layer, inert page) while the window widens is closed.
 */
import { SIDEBAR_MEDIA_QUERY } from './constants'

let isListening = false

/** Closes the open sheet once the viewport reaches `md`. */
export const initFilterSheet = (): void => {
  if (isListening) return
  isListening = true
  window.matchMedia(SIDEBAR_MEDIA_QUERY).addEventListener('change', (event) => {
    if (!event.matches) return
    const sheet = document.getElementById('search-filters')
    if (sheet instanceof HTMLDialogElement && sheet.open) sheet.close()
  })
}
