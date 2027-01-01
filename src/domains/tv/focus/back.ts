/**
 * Back of the remote outside the player.
 *
 * @module domains/tv/focus/back
 * @remarks
 * Goes back in the history while the TV pages have one; a page opened
 * directly goes to its parent (`data-tv-parent` on `<html>`). The home has
 * neither, so the key is left to the browser, which closes or leaves.
 */

/** Steps taken since the first page of the visit, kept by Astro's router. */
const getDepth = (): number =>
  Number((history.state as { index?: number } | null)?.index ?? 0)

/** @returns Whether the page handled it */
export const goBack = (go: (href: string) => unknown): boolean => {
  const { tvParent } = document.documentElement.dataset
  if (!tvParent) return false
  if (getDepth() > 0) history.back()
  else go(tvParent)
  return true
}
