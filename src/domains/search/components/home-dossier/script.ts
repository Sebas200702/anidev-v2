/**
 * Entry switcher of the home trending dossier.
 *
 * @module domains/search/components/home-dossier/script
 * @remarks
 * Delegated listeners (one pair for every dossier on the page). Without JS
 * the first entry stays visible and the tabs do nothing; every panel is in
 * the HTML, so switching never fetches.
 */
import {
  DOSSIER_KEY_STEPS,
  DOSSIER_PANEL_SELECTOR,
  DOSSIER_SELECTOR,
  DOSSIER_TAB_SELECTOR,
} from './constants'

type Root = Pick<Document, 'addEventListener' | 'removeEventListener'>

/** Shows entry `index` of `dossier` and marks its tab; returns that tab. */
const select = (dossier: Element, index: number): HTMLElement | undefined => {
  const tabs = [...dossier.querySelectorAll<HTMLElement>(DOSSIER_TAB_SELECTOR)]
  const panels = dossier.querySelectorAll<HTMLElement>(DOSSIER_PANEL_SELECTOR)
  const target = (index + tabs.length) % tabs.length
  tabs.forEach((tab, position) => {
    tab.setAttribute('aria-selected', String(position === target))
    tab.setAttribute('tabindex', position === target ? '0' : '-1')
  })
  panels.forEach((panel, position) => {
    panel.hidden = position !== target
  })
  return tabs[target]
}

/** The tab an event happened on, with its dossier. */
const resolve = (event: Event) => {
  const tab = (event.target as Element | null)?.closest?.(
    DOSSIER_TAB_SELECTOR
  ) as HTMLElement | null
  const dossier = tab?.closest(DOSSIER_SELECTOR)
  return tab && dossier
    ? { dossier, index: Number(tab.dataset.index) }
    : undefined
}

/**
 * Wires click and arrow-key selection under `root`.
 *
 * @param root - Event root (default `document`)
 * @returns Disposer removing both listeners
 */
export const initDossierTabs = (root: Root = document): (() => void) => {
  const onClick = (event: Event) => {
    const hit = resolve(event)
    if (hit) select(hit.dossier, hit.index)
  }
  const onKeydown = (event: Event) => {
    const step = DOSSIER_KEY_STEPS[(event as KeyboardEvent).key]
    const hit = step ? resolve(event) : undefined
    if (!hit) return
    event.preventDefault()
    select(hit.dossier, hit.index + step)?.focus()
  }
  root.addEventListener('click', onClick)
  root.addEventListener('keydown', onKeydown)
  return () => {
    root.removeEventListener('click', onClick)
    root.removeEventListener('keydown', onKeydown)
  }
}
