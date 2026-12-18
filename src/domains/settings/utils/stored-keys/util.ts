/**
 * Removes what the browser keeps under many keys.
 *
 * @module domains/settings/utils/stored-keys/util
 */

/** Removes every stored key that matches. */
export const removeStored = (isMatch: (key: string) => boolean): void => {
  for (const key of Object.keys(localStorage).filter(isMatch)) {
    localStorage.removeItem(key)
  }
}
