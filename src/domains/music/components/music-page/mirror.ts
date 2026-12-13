/**
 * @module domains/music/components/music-page/mirror
 * @remarks Keeps the song page in step with the player store. The page has no
 * dock until its song plays: when this song becomes the current item the
 * `PlayerDock` is mounted from the server-rendered `<template>` and the shell
 * is asked to rescan; when another song takes over it is removed again and the
 * page says what plays. It also mirrors the play label and the "Sonando ahora"
 * mark of the version playing.
 */
import { DOCK_CHANGED_EVENT } from '@player/constants'
import {
  selectCurrentItem,
  selectDisplayStatus,
} from '@player/stores/use-player-store/selectors'
import { playerStore } from '@player/stores/use-player-store/store'
import { getDockAction, getPlayLabel, isMusicItem } from './helpers'

const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Starts mirroring the store on the page.
 *
 * @param pageId - Resource id of the song of the page (`music:<id>`)
 * @returns A disposer
 */
export const bindMirror = (root: HTMLElement, pageId: string): (() => void) => {
  const slot = root.querySelector<HTMLElement>('[data-music-dock-slot]')
  const template = root.querySelector<HTMLTemplateElement>(
    'template[data-music-dock-template]'
  )
  const elsewhere = root.querySelector<HTMLElement>('[data-music-elsewhere]')
  const playLabel = root.querySelector('[data-music-play-label]')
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
  sync()
  return playerStore.subscribe(sync)
}
