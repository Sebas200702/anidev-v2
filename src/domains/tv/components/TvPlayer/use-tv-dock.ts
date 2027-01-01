/**
 * Plays the episode of the TV page being shown.
 *
 * @module domains/tv/components/TvPlayer/use-tv-dock
 * @remarks
 * The site only *loads* the episode of a page, paused; here the viewer already
 * chose it with the remote, so it starts. If the browser refuses (the page was
 * opened directly), the engine reports `paused` and the controls stay up.
 * When something else than this page moves the queue on to another episode (the
 * next season), the TV follows it with its own page.
 */
import { dispatch } from '@player/commands'
import {
  type DockRefs,
  EMPTY,
  readInitialDock,
  scanDock,
} from '@player/components/MediaShell/dock-scan'
import { freezeLayer, unfreezeLayer } from '@player/components/MediaShell'
import { playbackControls } from '@player/services/coordinator'
import { selectCurrentItem } from '@player/stores/use-player-store/selectors'
import { playerStore } from '@player/stores/use-player-store/store'
import type { MediaItem } from '@player/types'
import { getItemRoute } from '@player/utils/item-route'
import { openEpisode } from '@tv/player/navigate'
import { toTvHref } from '@tv/utils/tv-href'
import { useEffect, useState } from 'react'

const start = (item: MediaItem): void => {
  const current = selectCurrentItem(playerStore.getState())
  playerStore.setState((state) => ({
    ui: { ...state.ui, layerMode: 'docked' },
  }))
  if (current?.resourceId === item.resourceId) playbackControls.play()
  else dispatch({ type: 'playNow', item })
}

/** Dock of the page, tracked across client navigations. */
export const useTvDock = (): DockRefs => {
  const [dock, setDock] = useState<DockRefs>(readInitialDock)
  useEffect(() => {
    let shown: string | undefined
    const enter = () => {
      const found = scanDock()
      setDock(found)
      if (found.item) start(found.item)
      shown = found.item?.resourceId
      unfreezeLayer()
    }
    const leave = () => {
      shown = undefined
      freezeLayer()
      setDock(EMPTY)
    }
    const unsubscribe = playerStore.subscribe((state, previous) => {
      const item = selectCurrentItem(state)
      if (item === selectCurrentItem(previous)) return
      if (!shown || item?.kind !== 'episode' || item.resourceId === shown)
        return
      const href = toTvHref(getItemRoute(item) ?? '')
      shown = undefined
      if (href) openEpisode(href)
    })
    enter()
    document.addEventListener('astro:page-load', enter)
    document.addEventListener('astro:before-swap', leave)
    return () => {
      unsubscribe()
      document.removeEventListener('astro:page-load', enter)
      document.removeEventListener('astro:before-swap', leave)
    }
  }, [])
  return dock
}
