/**
 * Client wiring of the hero read button.
 *
 * @module domains/manga/components/manga-read-button/script
 * @remarks
 * Listeners sit on `document` and are bound once, so they survive
 * view-transition swaps and Back navigation (no per-node binding that could
 * go stale). The click listener captures so it runs before the view-transition
 * router's own link handler. `astro:page-load` and `pageshow` re-apply saved progress.
 */
import { syncReadButton } from './controller'
import { handleReadClick, handleReadKey } from './launch'
import { resumeReadButton } from './resume'

const sync = (): void => {
  syncReadButton()
  void resumeReadButton().catch(() => {})
}

// Capture phase: Astro's router handles link clicks in the bubble phase and
// would navigate to the href before an `unknown` click could preventDefault.
document.addEventListener('click', handleReadClick, true)
document.addEventListener('keydown', handleReadKey)
document.addEventListener('astro:page-load', sync)
window.addEventListener('pageshow', sync)
sync()
