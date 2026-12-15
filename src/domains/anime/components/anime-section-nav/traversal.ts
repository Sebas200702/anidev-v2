/**
 * Back/forward between tabs of one anime without a full router swap.
 *
 * @module domains/anime/components/anime-section-nav/traversal
 * @remarks
 * The ClientRouter's `popstate` listener is registered before any page
 * script, so it always handles history traversal. Instead of racing it, this
 * hooks its lifecycle: `astro:before-preparation` swaps in a loader that reads
 * the tab partial (cached), and `astro:before-swap` replaces the full-document
 * swap with a panel swap. The scrolling `#app` container is never replaced,
 * so the scroll position survives back/forward.
 *
 * @see https://docs.astro.build/en/guides/view-transitions/#lifecycle-events
 */
import type {
  TransitionBeforePreparationEvent,
  TransitionBeforeSwapEvent,
} from 'astro:transitions/client'
import {
  type AnimeDetailTab,
  type AnimeTabTarget,
  buildAnimeTabPartialHref,
  matchAnimeTabHref,
} from '@anime/utils/anime-detail-tab'

interface TabTraversalOptions {
  target: AnimeTabTarget
  fetchPanel: (href: string) => Promise<string | undefined>
  applyPanel: (tab: AnimeDetailTab, html: string) => void
}

/**
 * Intercepts router traversals between this anime's tabs.
 *
 * @returns A disposer that removes both lifecycle listeners
 */
export const bindTabTraversal = ({
  target,
  fetchPanel,
  applyPanel,
}: TabTraversalOptions): (() => void) => {
  let pending: { tab: AnimeDetailTab; html: string } | undefined

  const onBeforePreparation = (event: Event) => {
    const preparation = event as TransitionBeforePreparationEvent
    if (preparation.navigationType !== 'traverse') return
    // Entries with a query (timeline order) reload normally.
    if (preparation.to.search || preparation.from.search) return
    const tab = matchAnimeTabHref(preparation.to.pathname, target)
    if (!tab || !matchAnimeTabHref(preparation.from.pathname, target)) return
    const defaultLoader = preparation.loader
    preparation.loader = async () => {
      const html = await fetchPanel(
        buildAnimeTabPartialHref({ ...target, tab })
      )
      // Unknown partial: let the router load the full page as usual.
      if (html === undefined) return defaultLoader()
      pending = { tab, html }
      preparation.newDocument = document.implementation.createHTMLDocument(
        document.title
      )
    }
  }

  const onBeforeSwap = (event: Event) => {
    if (!pending) return
    const { tab, html } = pending
    pending = undefined
    ;(event as TransitionBeforeSwapEvent).swap = () => applyPanel(tab, html)
  }

  document.addEventListener('astro:before-preparation', onBeforePreparation)
  document.addEventListener('astro:before-swap', onBeforeSwap)
  return () => {
    document.removeEventListener(
      'astro:before-preparation',
      onBeforePreparation
    )
    document.removeEventListener('astro:before-swap', onBeforeSwap)
  }
}
