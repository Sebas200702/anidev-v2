/**
 * Finds the page's dock and keeps the layer mode in step with it.
 *
 * @module domains/player/components/MediaShell/use-dock
 * @remarks
 * Runs on mount (the island hydrates after the first page load) and on every
 * `astro:page-load`. `astro:before-swap` freezes the layer's rect and drops
 * the portal targets before the old page's DOM is replaced. With the
 * `floatOnScroll` preference an IntersectionObserver on the dock sends the
 * media to the mini-player while the dock is out of view.
 */
import { dispatch } from '@player/commands'
import { playerStore } from '@player/stores/use-player-store/store'
import { selectCurrentItem } from '@player/stores/use-player-store/selectors'
import type { MediaItem } from '@player/types'
import { parseDockItem } from '@player/utils/dock-item'
import { resolveDockMode } from '@player/utils/dock-mode'
import {
  endDockHandoff,
  isDockHandoffPending,
  onDockHandoffEnd,
} from '@player/utils/dock-handoff'
import { isQueueFollowing } from './use-queue-follow'
import { useEffect, useState } from 'react'
import { freezeLayer, unfreezeLayer } from './layer-sync'
import { startQueueFollow } from './use-queue-follow'

/** A page swapped part of its content (the anime tabs): the dock may have changed. */
const TAB_SWAPPED_EVENT = 'anime:tab-swapped'

/** Elements of the current page's dock. */
export interface DockRefs {
  element: HTMLElement | null
  item: MediaItem | null
  /** Slot for the docked control bar. */
  bar: HTMLElement | null
  /** Slot for the side queue. */
  queue: HTMLElement | null
  /** Slot for the phone queue peek (below `lg`). */
  peek: HTMLElement | null
  /** Chapter artwork frame, filled with the reader's second page (the first is usually credits). */
  artwork: HTMLElement | null
}

const EMPTY: DockRefs = {
  element: null,
  item: null,
  bar: null,
  queue: null,
  peek: null,
  artwork: null,
}

const scanDock = (): DockRefs => {
  const element = document.querySelector<HTMLElement>('[data-player-dock]')
  return {
    element,
    item: parseDockItem(element?.dataset.item),
    bar: document.querySelector('[data-player-dock-bar]'),
    queue: document.querySelector('[data-player-queue]'),
    peek: document.querySelector('[data-player-queue-peek]'),
    artwork: document.querySelector('[data-item-artwork]'),
  }
}

/**
 * Applies the layer mode and the dock's `data-state`.
 *
 * With `allowLoad` (page entry) a different current item is replaced by the
 * dock's, paused; without it the current item was played on purpose (a song
 * card) and stays, as the mini-player.
 */
export const applyDockMode = (
  dock: DockRefs,
  allowLoad: boolean,
  isFloating = false
): void => {
  const current = selectCurrentItem(playerStore.getState())
  const { layerMode, dockState } = resolveDockMode(
    current,
    dock.item,
    isFloating,
    allowLoad,
    !allowLoad && isQueueFollowing(),
    isDockHandoffPending()
  )
  if (
    allowLoad &&
    dockState === 'idle' &&
    layerMode === 'docked' &&
    dock.item
  ) {
    dispatch({ type: 'playNow', item: dock.item })
    playerStore.setState((state) => ({
      playback: { ...state.playback, status: 'paused' },
    }))
    applyDockMode(dock, false, isFloating)
    return
  }
  if (dock.element) dock.element.dataset.state = dockState
  playerStore.setState((state) =>
    state.ui.layerMode === layerMode
      ? state
      : { ui: { ...state.ui, layerMode } }
  )
}

/**
 * Dock of the page already in the DOM, `EMPTY` on the server.
 *
 * The slots only feed portals, which React never matches against the server
 * markup, so reading them in the first client render cannot mismatch; the
 * queue column then paints with the shell instead of after an effect.
 */
const readInitialDock = (): DockRefs =>
  typeof document === 'undefined' ? EMPTY : scanDock()

/** Tracks the dock of the page being shown. */
export const useDock = (): DockRefs => {
  const [dock, setDock] = useState<DockRefs>(readInitialDock)

  useEffect(() => {
    let current = EMPTY
    let isOffscreen = false
    let observer: IntersectionObserver | undefined
    const isFloating = () =>
      isOffscreen && playerStore.getState().prefs.floatOnScroll
    const apply = (allowLoad: boolean) =>
      applyDockMode(
        current.element ? current : scanDock(),
        allowLoad,
        isFloating()
      )
    const watch = (element: HTMLElement | null) => {
      observer?.disconnect()
      isOffscreen = false
      if (!element || typeof IntersectionObserver === 'undefined') return
      observer = new IntersectionObserver(([entry]) => {
        isOffscreen = !entry.isIntersecting
        apply(false)
      })
      observer.observe(element)
    }
    const scan = (isPageEntry: boolean) => {
      const previous = current
      current = scanDock()
      setDock(current)
      watch(current.element)
      // A tab swap keeps what the user played unless the dock's item changed.
      apply(
        isPageEntry || previous.item?.resourceId !== current.item?.resourceId
      )
      unfreezeLayer()
    }
    const onPageLoad = () => {
      endDockHandoff()
      scan(true)
    }
    const stopHandoff = onDockHandoffEnd(() => apply(false))
    const onTabSwapped = () => scan(false)
    const onBeforeSwap = () => {
      freezeLayer()
      current = EMPTY
      watch(null)
      setDock(EMPTY)
    }
    const onDockPlay = (event: Event) => {
      const button = (event.target as Element).closest(
        '[data-player-dock-play]'
      )
      const item = parseDockItem(
        button?.closest<HTMLElement>('[data-player-dock]')?.dataset.item
      )
      if (item) dispatch({ type: 'playNow', item })
    }
    const unsubscribe = playerStore.subscribe((state, previous) => {
      if (
        state.queue.playOrder === previous.queue.playOrder &&
        state.queue.cursor === previous.queue.cursor &&
        state.prefs.floatOnScroll === previous.prefs.floatOnScroll
      )
        return
      apply(false)
    })

    const stopFollow = startQueueFollow()

    scan(true)
    document.addEventListener('astro:page-load', onPageLoad)
    document.addEventListener(TAB_SWAPPED_EVENT, onTabSwapped)
    document.addEventListener('astro:before-swap', onBeforeSwap)
    document.addEventListener('click', onDockPlay)
    return () => {
      unsubscribe()
      stopFollow()
      stopHandoff()
      observer?.disconnect()
      document.removeEventListener('astro:page-load', onPageLoad)
      document.removeEventListener(TAB_SWAPPED_EVENT, onTabSwapped)
      document.removeEventListener('astro:before-swap', onBeforeSwap)
      document.removeEventListener('click', onDockPlay)
    }
  }, [])

  return dock
}
