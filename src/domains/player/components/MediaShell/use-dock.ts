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
import { dispatch, prepareToPlay } from '@player/commands'
import { playerStore } from '@player/stores/use-player-store/store'
import { roomSessionStore } from '@player/services/room-state'
import { parseDockItem } from '@player/utils/dock-item'
import { endDockHandoff, onDockHandoffEnd } from '@player/utils/dock-handoff'
import { useEffect, useState } from 'react'
import { applyDockMode } from './apply-dock-mode'
import { type DockRefs, EMPTY, readInitialDock, scanDock } from './dock-scan'
import { freezeLayer, unfreezeLayer } from './layer-sync'
import { startMiniPrefsWatch } from './mini-prefs-watch'
import { startQueueFollow } from './use-queue-follow'

export { applyDockMode } from './apply-dock-mode'
export type { DockRefs } from './dock-scan'

/** A page swapped part of its content (the anime tabs): the dock may have changed. */
const TAB_SWAPPED_EVENT = 'anime:tab-swapped'

/** Tracks the dock of the page being shown. */
export const useDock = (): DockRefs => {
  const [dock, setDock] = useState<DockRefs>(readInitialDock)

  useEffect(() => {
    let current = EMPTY
    let isOffscreen = false
    let observer: IntersectionObserver | undefined
    const isFloating = () =>
      isOffscreen && playerStore.getState().prefs.floatOnScroll
    const apply = (allowLoad: boolean, isRetuned = false) =>
      applyDockMode(
        current.element ? current : scanDock(),
        allowLoad,
        isFloating(),
        isRetuned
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
      if (item) {
        void prepareToPlay(item, () => {
          dispatch({ type: 'playNow', item })
          // Everybody changes with it, so it is watched in the room.
          const { room } = roomSessionStore.getState()
          if (room)
            void import('./browser').then((m) => m.navigateTo(room.href))
        })
      }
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

    // Out of the room, the page's own item takes the player again; into it,
    // the room may change to that item. Later, so the queue is in place first.
    const stopRoom = roomSessionStore.subscribe((state, previous) => {
      if (Boolean(previous.room) !== Boolean(state.room))
        queueMicrotask(() => apply(true))
    })
    const stopFollow = startQueueFollow()
    const stopMiniWatch = startMiniPrefsWatch((isRetuned) =>
      apply(false, isRetuned)
    )

    scan(true)
    document.addEventListener('astro:page-load', onPageLoad)
    document.addEventListener(TAB_SWAPPED_EVENT, onTabSwapped)
    document.addEventListener('astro:before-swap', onBeforeSwap)
    document.addEventListener('click', onDockPlay)
    return () => {
      unsubscribe()
      stopFollow()
      stopRoom()
      stopMiniWatch()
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
