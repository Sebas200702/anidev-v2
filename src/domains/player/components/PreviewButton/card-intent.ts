/**
 * Pointer, focus and touch intent priming for preview cards: buffers audio
 * ahead of a click without ever starting playback on hover or under Save-Data.
 *
 * @module domains/player/components/PreviewButton/card-intent
 */
import {
  hasSaveData,
  previewSlot,
  previewStore,
} from '@player/services/preview'
import {
  BUTTON_SELECTOR,
  CARD_SELECTOR,
  buttonsForTrack,
  isSlotActive,
  readMeta,
} from './button-state'

/** Creates the intent handlers with their own hovered/focused card sets. */
export const createCardIntent = () => {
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

  const reprimeEndedTrack = (musicId: number): void => {
    for (const button of buttonsForTrack(musicId)) {
      const card = button.closest(CARD_SELECTOR)
      if (card && (hoveredCards.has(card) || focusedCards.has(card))) {
        primeButton(button)
        return
      }
    }
  }

  return {
    onPointerDown,
    onPointerEnter,
    onPointerLeave,
    onFocusIn,
    onFocusOut,
    onTouchStart,
    reprimeEndedTrack,
  }
}
