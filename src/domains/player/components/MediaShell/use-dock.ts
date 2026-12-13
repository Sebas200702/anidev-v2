/**
 * Finds the page's dock and keeps the layer mode in step with it.
 *
 * @module domains/player/components/MediaShell/use-dock
 * @remarks
 * Runs on mount (the island hydrates after the first page load) and on every
 * `astro:page-load`, and again on `anime:tab-swapped` and `player:dock-changed`
 * (a page that docks the player after loading). `astro:before-swap` freezes the layer's rect and drops
 * the portal targets before the old page's DOM is replaced. With the
 * `floatOnScroll` preference an IntersectionObserver on the dock sends the
 * media to the mini-player while the dock is out of view.
 */
import { dispatch } from '@player/commands'
import { DOCK_CHANGED_EVENT } from '@player/constants'
import { playerStore } from '@player/stores/use-player-store/store'
import { selectCurrentItem } from '@player/stores/use-player-store/selectors'
import type { MediaItem } from '@player/types'
import { parseDockItem } from '@player/utils/dock-item'
import { resolveDockMode } from '@player/utils/dock-mode'
import { useEffect, useState } from 'react'
import { freezeLayer, unfreezeLayer } from './layer-sync'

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
}

const EMPTY: DockRefs = { element: null, item: null, bar: null, queue: null }

const scanDock = (): DockRefs => {
  const element = document.querySelector<HTMLElement>('[data-player-dock]')
  return {
    element,
    item: parseDockItem(element?.dataset.item),
    bar: document.querySelector('[data-player-dock-bar]'),
    queue: document.querySelector('[data-player-queue]'),
  }
}

/** Applies the layer mode and the dock's `data-state`, loading an idle dock's item (paused). */
export const applyDockMode = (
  dock: DockRefs,
  allowLoad: boolean,
  isFloating = false
): void => {
  const current = selectCurrentItem(playerStore.getState())
  const { layerMode, dockState } = resolveDockMode(
    current,
    dock.item,
    isFloating
  )
  if (allowLoad && dockState === 'idle' && dock.item) {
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

/** Tracks the dock of the page being shown. */
export const useDock = (): DockRefs => {
  const [dock, setDock] = useState<DockRefs>(EMPTY)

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
    const scan = () => {
      current = scanDock()
      setDock(current)
      watch(current.element)
      apply(true)
      unfreezeLayer()
    }
    const onBeforeSwap = () => {
      freezeLayer()
      current = EMPTY
      watch(null)
      setDock(EMPTY)
    }
    const onPlayHere = (event: Event) => {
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

    scan()
    document.addEventListener('astro:page-load', scan)
    document.addEventListener(TAB_SWAPPED_EVENT, scan)
    document.addEventListener(DOCK_CHANGED_EVENT, scan)
    document.addEventListener('astro:before-swap', onBeforeSwap)
    document.addEventListener('click', onPlayHere)
    return () => {
      unsubscribe()
      observer?.disconnect()
      document.removeEventListener('astro:page-load', scan)
      document.removeEventListener(TAB_SWAPPED_EVENT, scan)
      document.removeEventListener(DOCK_CHANGED_EVENT, scan)
      document.removeEventListener('astro:before-swap', onBeforeSwap)
      document.removeEventListener('click', onPlayHere)
    }
  }, [])

  return dock
}
