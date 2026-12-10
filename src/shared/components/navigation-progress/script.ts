/**
 * Client wiring of {@link NavigationProgress}.
 *
 * @module shared/components/navigation-progress/script
 * @remarks
 * `astro:before-preparation` (a link or form starts a View Transition)
 * starts the bar, dims `<main>` and makes it `inert`; `astro:page-load`
 * lifts the dim and completes the bar after the cross-fade finishes. The swap brings a fresh `<main>` and `<html>`
 * attributes, so the busy state clears itself; `pageshow` covers a page
 * restored from the back/forward cache mid-navigation.
 */
import {
  finishLoadingBar,
  startLoadingBar,
} from '@components/loading-bar/control'
import { NAVIGATION_PROGRESS_SELECTOR } from './constants'

const getBar = () =>
  document.querySelector<HTMLElement>(NAVIGATION_PROGRESS_SELECTOR)

/** Navigation phase the page is in. */
type NavigationPhase = 'navigating' | 'idle'

/** Dims `<main>` and makes it `inert` while navigating; lifts both after. */
const applyNavigationPhase = (phase: NavigationPhase) => {
  const isNavigating = phase === 'navigating'
  document.documentElement.toggleAttribute('data-navigating', isNavigating)
  const main = document.querySelector('main')
  if (main) main.inert = isNavigating
}

/** View Transition of the navigation in flight, from `astro:before-swap`. */
let transition: { finished: Promise<unknown> } | undefined

/**
 * Completes the bar once the page cross-fade is over: during it the screen
 * shows snapshots, so a fill finished earlier would never be seen.
 */
const finishNavigation = async () => {
  applyNavigationPhase('idle')
  const pending = transition
  transition = undefined
  await pending?.finished.catch(() => undefined)
  const bar = getBar()
  if (bar) finishLoadingBar(bar)
}

let isListening = false

/** Registers the listeners once (the module survives page swaps). */
export const initNavigationProgress = (): void => {
  if (isListening) return
  isListening = true
  document.addEventListener('astro:before-preparation', () => {
    const bar = getBar()
    if (bar) startLoadingBar(bar)
    applyNavigationPhase('navigating')
  })
  document.addEventListener('astro:before-swap', (event) => {
    transition = event.viewTransition
  })
  document.addEventListener('astro:page-load', () => void finishNavigation())
  window.addEventListener('pageshow', () => void finishNavigation())
}
