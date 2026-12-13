/**
 * @module domains/music/components/music-page/script
 * @remarks Client controller of the song page. It owns no audio: every action
 * goes to the persistent player through its commands. The page has no dock
 * until its song plays: when this song becomes the current item the controller
 * mounts the `PlayerDock` (from the `<template>` the server rendered) and asks
 * the shell to rescan; when another song takes over it removes it again and
 * says what is playing. All state shown here mirrors the player store.
 */
import { dispatch, playMusic } from '@player/commands'
import { DOCK_CHANGED_EVENT } from '@player/constants'
import { musicControls } from '@player/engines/audio/session/controls'
import { playbackControls } from '@player/services/coordinator/controls'
import {
  selectCurrentItem,
  selectDisplayStatus,
} from '@player/stores/use-player-store/selectors'
import { playerStore } from '@player/stores/use-player-store/store'
import { parseDockItem } from '@player/utils/dock-item'
import { openQueue } from '@player/components/QueueDrawer'
import { bindLike } from './like'
import { bindPlaylistMenu } from './playlist-menu'
import { MUSIC_PAGE_MESSAGES, PAGE_SELECTOR } from './constants'
import {
  buildPlayItem,
  getDockAction,
  getPlayLabel,
  isMusicItem,
  type PlayChoice,
} from './helpers'

const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

const bindPage = (root: HTMLElement): (() => void) => {
  const item = parseDockItem(root.dataset.item)
  if (!isMusicItem(item)) return () => {}
  const pageId = item.resourceId
  const slot = root.querySelector<HTMLElement>('[data-music-dock-slot]')
  const template = root.querySelector<HTMLTemplateElement>(
    'template[data-music-dock-template]'
  )
  const elsewhere = root.querySelector<HTMLElement>('[data-music-elsewhere]')
  const note = root.querySelector<HTMLElement>('[data-music-note]')
  const playLabel = root.querySelector('[data-music-play-label]')
  const say = (message: string) => {
    if (note) note.textContent = message
  }

  const setDock = (isMounted: boolean) => {
    if (!slot || !template) return
    if (isMounted) slot.append(template.content.cloneNode(true))
    else slot.replaceChildren()
    slot.hidden = !isMounted
    root.dataset.docked = String(isMounted)
    document.dispatchEvent(new Event(DOCK_CHANGED_EVENT))
    if (isMounted)
      slot.scrollIntoView({
        block: 'nearest',
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      })
  }

  let lastSignature = ''
  const sync = () => {
    const state = playerStore.getState()
    const current = selectCurrentItem(state)
    const status = selectDisplayStatus(state)
    const isThisSong = current?.resourceId === pageId
    const version =
      isThisSong && isMusicItem(current) ? current.payload.version : undefined
    const signature = `${current?.resourceId}|${status}|${version}|${slot?.childElementCount}`
    if (signature === lastSignature) return
    lastSignature = signature

    const action = getDockAction({
      currentId: current?.resourceId,
      pageId,
      isMounted: Boolean(slot?.childElementCount),
    })
    if (action !== 'none') setDock(action === 'mount')
    if (playLabel) playLabel.textContent = getPlayLabel({ isThisSong, status })
    if (elsewhere) {
      elsewhere.hidden = isThisSong || !current
      const title = elsewhere.querySelector('[data-music-elsewhere-title]')
      if (title && current) title.textContent = current.title
    }
    for (const card of root.querySelectorAll<HTMLElement>(
      '[data-music-version-card]'
    )) {
      const isNow =
        isThisSong && Number(card.dataset.musicVersionCard) === (version ?? 1)
      card
        .querySelector<HTMLElement>('[data-music-version-now]')
        ?.toggleAttribute('hidden', !isNow)
    }
  }

  const playChoice = async (choice: PlayChoice) => {
    const current = selectCurrentItem(playerStore.getState())
    if (current?.resourceId !== pageId)
      return dispatch({ type: 'playNow', item: buildPlayItem(item, choice) })
    await musicControls.setVersion(choice.version)
    if (choice.mode === 'video')
      await musicControls.setResolution(choice.resolution)
    await musicControls.setMode(choice.mode)
  }

  const onClick = (event: MouseEvent) => {
    if (!(event.target instanceof Element)) return
    const target = event.target
    if (target.closest('[data-music-play]')) {
      const current = selectCurrentItem(playerStore.getState())
      if (current?.resourceId === pageId) return playbackControls.toggle()
      return dispatch({ type: 'playNow', item: buildPlayItem(item) })
    }
    if (target.closest('[data-music-enqueue]')) {
      dispatch({ type: 'enqueue', item: buildPlayItem(item) })
      return say(MUSIC_PAGE_MESSAGES.queued)
    }
    const version = target.closest<HTMLElement>('[data-music-version]')
    if (version)
      return void playChoice({
        mode: version.dataset.musicMode === 'video' ? 'video' : 'audio',
        version: Number(version.dataset.musicVersion),
        resolution: version.dataset.musicResolution ?? '',
      })
    const row = target.closest<HTMLElement>(
      '[data-music-row-play],[data-music-row-enqueue]'
    )
    if (row) {
      const id = row.dataset.musicRowPlay ?? row.dataset.musicRowEnqueue
      playMusic(
        {
          audioUrl: `/media/music/${id}/audio`,
          title: row.dataset.title ?? '',
          artist: row.dataset.artist,
          artworkUrl: row.dataset.cover,
        },
        { isEnqueue: row.dataset.musicRowEnqueue !== undefined }
      )
    }
    if (target.closest('[data-music-open-queue]')) openQueue()
  }

  root.addEventListener('click', onClick)
  const unsubscribe = playerStore.subscribe(sync)
  const disposers = [bindLike(root, say), bindPlaylistMenu(root, say)]
  sync()
  return () => {
    root.removeEventListener('click', onClick)
    unsubscribe()
    for (const dispose of disposers) dispose()
  }
}

/**
 * Wires the song page currently in the DOM.
 *
 * @returns A disposer; call it before initialising again on `astro:page-load`
 */
export const initMusicPage = (): (() => void) => {
  const root = document.querySelector<HTMLElement>(PAGE_SELECTOR)
  return root ? bindPage(root) : () => {}
}
