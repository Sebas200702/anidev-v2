/**
 * Delegated controller for every 30 s preview button on the page.
 *
 * @module domains/player/components/PreviewButton/script
 * @remarks
 * One set of document listeners and one `previewStore` subscription drive all
 * `[data-preview-btn]` controls without hydrating React islands. Position ticks
 * touch only the active track's button(s). Intent priming (`pointerenter`,
 * `focusin`, `touchstart` on `[data-preview-card]`, plus `pointerdown` /
 * `focusin` on the button itself) buffers audio ahead of a click without ever
 * starting playback on hover or under Save-Data.
 */
import {
  hasSaveData,
  isPreviewUnavailable,
  previewSlot,
  previewStore,
} from '@player/services/preview'
import type { PreviewSource, PreviewState } from '@player/services/preview'

const BUTTON_SELECTOR = '[data-preview-btn]'
const CARD_SELECTOR = '[data-preview-card]'

interface ButtonMeta {
  musicId: number
  source: PreviewSource
}

const isSlotActive = (status: PreviewState['status']): boolean =>
  status === 'playing' || status === 'loading'

const getLabel = (status: PreviewState['status'] | 'unavailable'): string => {
  if (status === 'unavailable') return 'No preview'
  if (status === 'playing' || status === 'loading') return 'Stop preview'
  return 'Play 30-second preview'
}

const readMeta = (button: HTMLButtonElement): ButtonMeta | null => {
  const musicId = Number(button.dataset.previewId)
  const audioUrl = button.dataset.previewUrl
  if (!Number.isFinite(musicId) || !audioUrl) return null
  const rawDuration = button.dataset.previewDuration
  const parsedDuration =
    rawDuration !== undefined ? Number(rawDuration) : undefined
  const duration =
    parsedDuration !== undefined && Number.isFinite(parsedDuration)
      ? parsedDuration
      : undefined
  return { musicId, source: { audioUrl, duration } }
}

const buttonsForTrack = (musicId: number): NodeListOf<HTMLButtonElement> =>
  document.querySelectorAll<HTMLButtonElement>(
    `${BUTTON_SELECTOR}[data-preview-id="${musicId}"]`
  )

const applyButtonState = (
  button: HTMLButtonElement,
  state: PreviewState
): void => {
  const meta = readMeta(button)
  if (!meta) return
  const slotStatus = state.musicId === meta.musicId ? state.status : 'idle'
  const status = isPreviewUnavailable(meta.musicId) ? 'unavailable' : slotStatus
  const isPlaying = status === 'playing'
  const isActive = isPlaying || status === 'loading'
  const progress =
    state.musicId === meta.musicId && state.duration > 0
      ? state.position / state.duration
      : 0
  const percent = `${Math.min(Math.max(progress, 0), 1) * 100}%`

  button.setAttribute('aria-label', getLabel(status))
  button.setAttribute('aria-pressed', String(isActive))
  button.setAttribute('aria-busy', String(status === 'loading'))
  button.disabled = status === 'unavailable'

  if (status === 'error') {
    button.title = 'Preview unavailable'
    button.dataset.previewError = ''
  } else {
    button.removeAttribute('title')
    delete button.dataset.previewError
  }

  button.style.setProperty('--p', isPlaying ? percent : '0%')
}

let disposeCurrent: (() => void) | undefined

/**
 * Installs one delegated listener set and store subscription for all preview
 * buttons on the page.
 *
 * @remarks Idempotent: a second call replaces the previous listeners.
 * @returns A disposer that removes all listeners and the store subscription.
 */
export const initPreviewButtons = (): (() => void) => {
  disposeCurrent?.()

  const hoveredCards = new WeakSet<Element>()
  const focusedCards = new WeakSet<Element>()

  const primeButton = (button: HTMLButtonElement | null): void => {
    if (!button) return
    const meta = readMeta(button)
    if (meta) previewSlot.prime(meta.musicId, meta.source)
  }

  const releaseCardIfIdle = (card: Element): void => {
    if (hoveredCards.has(card) || focusedCards.has(card)) return
    const button = card.querySelector<HTMLButtonElement>(BUTTON_SELECTOR)
    const meta = button ? readMeta(button) : null
    if (!meta) return
    const state = previewStore.getState()
    const isActive =
      state.musicId === meta.musicId && isSlotActive(state.status)
    if (!isActive) previewSlot.release(meta.musicId)
  }

  const onClick = (event: MouseEvent): void => {
    if (!(event.target instanceof Element)) return
    const button = event.target.closest<HTMLButtonElement>(BUTTON_SELECTOR)
    if (!button || button.disabled) return
    const meta = readMeta(button)
    if (!meta) return
    const state = previewStore.getState()
    const isActive =
      state.musicId === meta.musicId && isSlotActive(state.status)
    if (isActive) previewSlot.stop()
    else void previewSlot.start(meta.musicId, meta.source)
  }

  const onPointerDown = (event: PointerEvent): void => {
    if (!(event.target instanceof Element)) return
    const button = event.target.closest<HTMLButtonElement>(BUTTON_SELECTOR)
    if (button) primeButton(button)
  }

  const onPointerEnter = (event: Event): void => {
    if (
      !(event.target instanceof Element) ||
      !event.target.matches(CARD_SELECTOR)
    )
      return
    hoveredCards.add(event.target)
    if (!hasSaveData()) {
      primeButton(
        event.target.querySelector<HTMLButtonElement>(BUTTON_SELECTOR)
      )
    }
  }

  const onPointerLeave = (event: Event): void => {
    if (
      !(event.target instanceof Element) ||
      !event.target.matches(CARD_SELECTOR)
    )
      return
    // A touch pointer leaves right before its click: keep the element.
    if ((event as PointerEvent).pointerType === 'touch') return
    hoveredCards.delete(event.target)
    releaseCardIfIdle(event.target)
  }

  const onFocusIn = (event: FocusEvent): void => {
    if (!(event.target instanceof Element)) return
    const card = event.target.closest(CARD_SELECTOR)
    const directButton =
      event.target.closest<HTMLButtonElement>(BUTTON_SELECTOR)
    if (card) focusedCards.add(card)
    if (directButton) {
      primeButton(directButton)
    } else if (card && !hasSaveData()) {
      primeButton(card.querySelector<HTMLButtonElement>(BUTTON_SELECTOR))
    }
  }

  const onFocusOut = (event: FocusEvent): void => {
    if (!(event.target instanceof Element)) return
    const card = event.target.closest(CARD_SELECTOR)
    if (!card) return
    const next = event.relatedTarget
    if (next instanceof Node && card.contains(next)) return
    focusedCards.delete(card)
    releaseCardIfIdle(card)
  }

  const onTouchStart = (event: Event): void => {
    if (hasSaveData() || !(event.target instanceof Element)) return
    const directButton =
      event.target.closest<HTMLButtonElement>(BUTTON_SELECTOR)
    const card = event.target.closest(CARD_SELECTOR)
    primeButton(
      directButton ??
        card?.querySelector<HTMLButtonElement>(BUTTON_SELECTOR) ??
        null
    )
  }

  const syncAll = (): void => {
    const state = previewStore.getState()
    for (const button of document.querySelectorAll<HTMLButtonElement>(
      BUTTON_SELECTOR
    )) {
      applyButtonState(button, state)
    }
  }

  const endedTrackId = (
    state: PreviewState,
    prev: PreviewState
  ): number | undefined => {
    if (prev.musicId === undefined || !isSlotActive(prev.status)) return
    const continues =
      state.musicId === prev.musicId && isSlotActive(state.status)
    return continues ? undefined : prev.musicId
  }

  const reprimeEndedTrack = (musicId: number): void => {
    for (const button of buttonsForTrack(musicId)) {
      const card = button.closest(CARD_SELECTOR)
      if (card && (hoveredCards.has(card) || focusedCards.has(card))) {
        primeButton(button)
        return
      }
    }
  }

  const onStoreChange = (state: PreviewState, prev: PreviewState): void => {
    const affected = new Set<number>()
    if (prev.musicId !== undefined) affected.add(prev.musicId)
    if (state.musicId !== undefined) affected.add(state.musicId)

    for (const musicId of affected) {
      for (const button of buttonsForTrack(musicId)) {
        applyButtonState(button, state)
      }
    }

    // Re-prime a track that just finished if pointer or focus is still on its card.
    const endedId = endedTrackId(state, prev)
    if (endedId !== undefined && !hasSaveData()) reprimeEndedTrack(endedId)
  }

  document.addEventListener('click', onClick)
  document.addEventListener('pointerdown', onPointerDown)
  document.addEventListener('pointerenter', onPointerEnter, true)
  document.addEventListener('pointerleave', onPointerLeave, true)
  document.addEventListener('focusin', onFocusIn)
  document.addEventListener('focusout', onFocusOut)
  document.addEventListener('touchstart', onTouchStart, { passive: true })
  const unsubscribe = previewStore.subscribe(onStoreChange)
  syncAll()

  const dispose = () => {
    unsubscribe()
    document.removeEventListener('click', onClick)
    document.removeEventListener('pointerdown', onPointerDown)
    document.removeEventListener('pointerenter', onPointerEnter, true)
    document.removeEventListener('pointerleave', onPointerLeave, true)
    document.removeEventListener('focusin', onFocusIn)
    document.removeEventListener('focusout', onFocusOut)
    document.removeEventListener('touchstart', onTouchStart)
  }
  disposeCurrent = dispose
  return dispose
}
