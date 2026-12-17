/**
 * Second press that a button asks for before something cannot be undone.
 *
 * @module domains/settings/utils/confirm-button/util
 */

const RESET_MS = 4000

/**
 * Asks on the first press and confirms on the second, if it comes soon.
 *
 * @returns Whether this press confirms
 */
export const confirmPress = (button: HTMLButtonElement): boolean => {
  const label = button.querySelector('[data-label]') ?? button
  const { original } = button.dataset
  if (original !== undefined) {
    label.textContent = original
    delete button.dataset.original
    return true
  }
  button.dataset.original = label.textContent ?? ''
  label.textContent = 'Press again'
  window.setTimeout(() => {
    if (button.dataset.original === undefined) return
    label.textContent = button.dataset.original
    delete button.dataset.original
  }, RESET_MS)
  return false
}
