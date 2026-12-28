/**
 * DOM side of the chapter loader (skeleton, status line, give-up block).
 *
 * @module domains/manga/components/manga-chapter-list/loader
 * @remarks
 * Targets the markup of `chapter-loader.astro` through `data-manga-*` hooks.
 */
import { clientText } from '@shared/i18n/translate/client'
import { LOADER_STATUS, type LoaderPhase } from './loader-state'

const set = (root: ParentNode, selector: string, hidden: boolean): void => {
  const element = root.querySelector<HTMLElement>(selector)
  if (element) element.hidden = hidden
}

/** True when at least one chapter row is on screen. */
export const hasRows = (root: ParentNode): boolean =>
  (root.querySelector('[data-manga-chapter-rows]')?.children.length ?? 0) > 0

/** Shows exactly the loader parts that belong to `phase`. */
export const applyPhase = (root: ParentNode, phase: LoaderPhase): void => {
  set(root, '[data-manga-loader]', phase === 'done')
  const live = phase === 'searching' || phase === 'still-looking'
  set(root, '[data-manga-skeleton]', !live)
  set(root, '[data-manga-status]', !live)
  set(root, '[data-manga-giveup]', phase !== 'gave-up')
  if (live) {
    const status = root.querySelector('[data-manga-status]')
    if (status) status.textContent = clientText(LOADER_STATUS[phase])
  }
}
