/**
 * DOM wiring of the card previews: delegated pointer listeners.
 *
 * @module domains/player/services/preview/dom
 * @remarks
 * Any element marked `data-preview-card` is a preview card; its track comes
 * from `data-preview-id`, from the play button inside it (`data-theme-play`
 * or `data-qs-play`, an audio URL) or, for a queue row, from the queue item.
 * Mouse and pen use hover intent, touch uses a long press; keyboard focus
 * never starts a preview (the explicit preview button does). While the
 * preview of a card plays it carries `data-preview-state="playing"` and
 * `--preview-progress` for the stylesheet's ring and bar.
 */
import { playerStore } from '@player/stores/use-player-store/store'
import { parseMusicId } from '@player/utils/music-item'
import { hasUserActivation } from './activation'
import { PREVIEW_PRESS_SLOP_PX } from './constants'
import { createHoverPreview } from './hover'
import { previewSlot } from './service'
import { previewStore } from './store'

const CARD = '[data-preview-card]'
const PLAY_BUTTONS = '[data-theme-play], [data-qs-play]'

/** Track id of a preview card, or `undefined` when it has none. */
export const resolvePreviewId = (card: HTMLElement): number | undefined => {
  const explicit = Number(card.dataset.previewId)
  if (Number.isInteger(explicit) && explicit > 0) return explicit
  const button = card.querySelector<HTMLElement>(PLAY_BUTTONS)
  const url = button?.dataset.themePlay ?? button?.dataset.qsPlay
  if (url) return parseMusicId(url)
  const uid = card.dataset.queueRow
  const item = uid ? playerStore.getState().queue.items[uid] : undefined
  return item?.kind === 'music' ? item.payload.musicId : undefined
}

const getCard = (target: EventTarget | null) =>
  target instanceof Element ? target.closest<HTMLElement>(CARD) : null

let dispose: (() => void) | undefined

/**
 * Installs the delegated listeners once (a second call replaces the first).
 *
 * @returns Removes the listeners and stops a preview this wiring started
 */
export const initPreviewHover = (): (() => void) => {
  dispose?.()
  let sawGesture = false
  const hover = createHoverPreview<HTMLElement>({
    slot: previewSlot,
    getActiveId() {
      const { status, musicId } = previewStore.getState()
      return status === 'playing' || status === 'loading' ? musicId : undefined
    },
    isHoverEnabled: () =>
      playerStore.getState().prefs.previewOnHover &&
      hasUserActivation(navigator, sawGesture),
  })
  let marked: HTMLElement | undefined
  const onGesture = () => {
    sawGesture = true
  }
  let touch: { x: number; y: number } | undefined
  let touchedAt = 0

  const mark = () => {
    const state = previewStore.getState()
    const owner = hover.getOwnedKey()
    const isLive = state.status === 'playing' && owner?.isConnected
    if (marked && (marked !== owner || !isLive)) {
      marked.removeAttribute('data-preview-state')
      marked.style.removeProperty('--preview-progress')
      marked = undefined
    }
    if (!isLive || !owner) return
    marked = owner
    owner.dataset.previewState = 'playing'
    const ratio = state.duration > 0 ? state.position / state.duration : 0
    owner.style.setProperty('--preview-progress', `${ratio * 100}%`)
  }
  const unsubscribe = previewStore.subscribe(mark)

  const onOver = (event: PointerEvent) => {
    if (event.pointerType === 'touch') return
    const card = getCard(event.target)
    if (!card || card.contains(event.relatedTarget as Node | null)) return
    const id = resolvePreviewId(card)
    if (id !== undefined) hover.enter(card, id)
  }
  const onOut = (event: PointerEvent) => {
    if (event.pointerType === 'touch') return
    const card = getCard(event.target)
    if (!card || card.contains(event.relatedTarget as Node | null)) return
    hover.leave(card)
  }
  const onDown = (event: PointerEvent) => {
    if (event.pointerType !== 'touch') return
    const card = getCard(event.target)
    const id = card ? resolvePreviewId(card) : undefined
    if (!card || id === undefined) return
    touch = { x: event.clientX, y: event.clientY }
    touchedAt = Date.now()
    hover.pressStart(card, id)
  }
  const onMove = (event: PointerEvent) => {
    if (!touch || event.pointerType !== 'touch') return
    const moved = Math.hypot(event.clientX - touch.x, event.clientY - touch.y)
    if (moved > PREVIEW_PRESS_SLOP_PX) hover.cancel()
  }
  const onEnd = (event: PointerEvent) => {
    if (event.pointerType !== 'touch') return
    touch = undefined
    touchedAt = Date.now()
    hover.cancel()
  }
  const onClick = (event: MouseEvent) => {
    if (!hover.consumeFired()) return
    event.preventDefault()
    event.stopPropagation()
  }
  const onContextMenu = (event: Event) => {
    if (getCard(event.target) && Date.now() - touchedAt < 1500)
      event.preventDefault()
  }
  const onLeavePage = () => {
    const owner = hover.getOwnedKey()
    hover.cancel()
    if (owner) hover.leave(owner)
  }

  document.addEventListener('pointerdown', onGesture, true)
  document.addEventListener('keydown', onGesture, true)
  document.addEventListener('pointerover', onOver)
  document.addEventListener('pointerout', onOut)
  document.addEventListener('pointerdown', onDown)
  document.addEventListener('pointermove', onMove)
  document.addEventListener('pointerup', onEnd)
  document.addEventListener('pointercancel', onEnd)
  document.addEventListener('click', onClick, true)
  document.addEventListener('contextmenu', onContextMenu)
  document.addEventListener('astro:before-swap', onLeavePage)
  dispose = () => {
    onLeavePage()
    unsubscribe()
    document.removeEventListener('pointerdown', onGesture, true)
    document.removeEventListener('keydown', onGesture, true)
    document.removeEventListener('pointerover', onOver)
    document.removeEventListener('pointerout', onOut)
    document.removeEventListener('pointerdown', onDown)
    document.removeEventListener('pointermove', onMove)
    document.removeEventListener('pointerup', onEnd)
    document.removeEventListener('pointercancel', onEnd)
    document.removeEventListener('click', onClick, true)
    document.removeEventListener('contextmenu', onContextMenu)
    document.removeEventListener('astro:before-swap', onLeavePage)
    mark()
  }
  return dispose
}
