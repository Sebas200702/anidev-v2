/**
 * Button metadata and state projection for the preview buttons.
 *
 * @module domains/player/components/PreviewButton/button-state
 */
import { clientText } from '@shared/i18n/translate/client'
import {
  isPreviewUnavailable,
  type PreviewSource,
  type PreviewState,
} from '@player/services/preview'

export const BUTTON_SELECTOR = '[data-preview-btn]'
export const CARD_SELECTOR = '[data-preview-card]'

export interface ButtonMeta {
  musicId: number
  source: PreviewSource
}

export const isSlotActive = (status: PreviewState['status']): boolean =>
  status === 'playing' || status === 'loading'

const getLabel = (status: PreviewState['status'] | 'unavailable'): string => {
  if (status === 'unavailable') return clientText('No preview')
  if (status === 'playing' || status === 'loading')
    return clientText('Stop preview')
  return clientText('Play 30-second preview')
}

export const readMeta = (button: HTMLButtonElement): ButtonMeta | null => {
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

export const buttonsForTrack = (
  musicId: number
): NodeListOf<HTMLButtonElement> =>
  document.querySelectorAll<HTMLButtonElement>(
    `${BUTTON_SELECTOR}[data-preview-id="${musicId}"]`
  )

export const applyButtonState = (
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
    button.title = clientText('Preview unavailable')
    button.dataset.previewError = ''
  } else {
    button.removeAttribute('title')
    delete button.dataset.previewError
  }

  button.style.setProperty('--p', isPlaying ? percent : '0%')
}

export const endedTrackId = (
  state: PreviewState,
  prev: PreviewState
): number | undefined => {
  if (prev.musicId === undefined || !isSlotActive(prev.status)) return
  const continues = state.musicId === prev.musicId && isSlotActive(state.status)
  return continues ? undefined : prev.musicId
}

/** Applies the preview state to every button on the page. */
export const syncAllButtons = (state: PreviewState): void => {
  for (const button of document.querySelectorAll<HTMLButtonElement>(
    BUTTON_SELECTOR
  )) {
    applyButtonState(button, state)
  }
}
