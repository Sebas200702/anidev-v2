/**
 * Navigation links a page puts on its dock for the episode bars.
 *
 * @module domains/player/utils/dock-links/util
 * @remarks
 * The page writes them as `data-*` attributes (markup is text, so reading is
 * defensive); the shell reads them to wire previous, next and the
 * next-episode card without knowing anime routes.
 */

/** Links and next-episode card data of a dock. */
export interface DockLinks {
  previousHref?: string
  nextHref?: string
  nextNumber?: number
  nextTitle?: string
  nextImageUrl?: string
}

/** Only same-site paths are followed. */
const isLocalHref = (value: string | undefined): value is string =>
  value !== undefined && value.startsWith('/') && !value.startsWith('//')

/** Reads the dock's `dataset`; unknown or unsafe values are dropped. */
export const readDockLinks = (dataset: DOMStringMap | undefined): DockLinks => {
  if (!dataset) return {}
  const number = Number(dataset.nextNumber)
  return {
    previousHref: isLocalHref(dataset.previousHref)
      ? dataset.previousHref
      : undefined,
    nextHref: isLocalHref(dataset.nextHref) ? dataset.nextHref : undefined,
    nextNumber: Number.isInteger(number) && number > 0 ? number : undefined,
    nextTitle: dataset.nextTitle || undefined,
    nextImageUrl: dataset.nextImageUrl || undefined,
  }
}
