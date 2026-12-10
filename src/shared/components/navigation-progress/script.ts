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
import { setLoadingBar } from '@components/loading-bar/control'

const BAR = '[data-navigation-progress]'

const setBar = (isLoading: boolean) => {
  const bar = document.querySelector<HTMLElement>(BAR)
  if (bar) setLoadingBar(bar, isLoading)
}

const setNavigating = (isNavigating: boolean) => {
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
const finish = async () => {
  setNavigating(false)
  const pending = transition
  transition = undefined
  await pending?.finished.catch(() => undefined)
  setBar(false)
}

let isListening = false

/** Registers the listeners once (the module survives page swaps). */
export const initNavigationProgress = (): void => {
  if (isListening) return
  isListening = true
  document.addEventListener('astro:before-preparation', () => {
    setBar(true)
    setNavigating(true)
  })
  document.addEventListener('astro:before-swap', (event) => {
    transition = event.viewTransition
  })
  document.addEventListener('astro:page-load', () => void finish())
  window.addEventListener('pageshow', () => void finish())
}
