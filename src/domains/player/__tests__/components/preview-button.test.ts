// @vitest-environment happy-dom
/**
 * Unit tests for the delegated preview button controller.
 *
 * @module domains/player/__tests__/components/preview-button
 */
import { initPreviewButtons } from '@player/components/PreviewButton/script'
import {
  clearUnavailablePreviews,
  markPreviewUnavailable,
  previewSlot,
  previewStore,
} from '@player/services/preview'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

let host: HTMLElement
let dispose: () => void

interface ButtonOptions {
  musicId: number
  audioUrl: string
  duration?: number
}

const makeButtonMarkup = ({
  musicId,
  audioUrl,
  duration,
}: ButtonOptions): string =>
  `<button type="button" data-preview-btn data-preview-id="${musicId}" data-preview-url="${audioUrl}"${duration !== undefined ? ` data-preview-duration="${duration}"` : ''} aria-label="Play 30-second preview" aria-pressed="false" aria-busy="false" style="--p: 0%"></button>`

const mount = (html: string) => {
  host.innerHTML = html
  dispose = initPreviewButtons()
}

const button = (id?: number) =>
  host.querySelector(
    id !== undefined
      ? `[data-preview-btn][data-preview-id="${id}"]`
      : '[data-preview-btn]'
  ) as HTMLButtonElement

beforeEach(() => {
  host = document.createElement('div')
  document.body.append(host)
  dispose = () => {}
  vi.spyOn(previewSlot, 'prime').mockImplementation(() => {})
  vi.spyOn(previewSlot, 'release').mockImplementation(() => {})
  vi.spyOn(previewSlot, 'start').mockResolvedValue(undefined)
  vi.spyOn(previewSlot, 'stop').mockImplementation(() => {})
  previewStore.setState({ status: 'idle', position: 0, duration: 0 }, true)
  clearUnavailablePreviews()
  Object.defineProperty(navigator, 'connection', {
    value: undefined,
    configurable: true,
  })
})

afterEach(() => {
  dispose()
  host.remove()
  vi.restoreAllMocks()
})

describe('initPreviewButtons', () => {
  it('starts the preview synchronously with the card audio on click', () => {
    mount(
      makeButtonMarkup({
        musicId: 1,
        audioUrl: '/media/music/1/audio',
        duration: 90,
      })
    )
    button().click()
    expect(previewSlot.start).toHaveBeenCalledWith(1, {
      audioUrl: '/media/music/1/audio',
      duration: 90,
    })
  })

  it('stops on a second click and updates aria-label and aria-pressed', () => {
    mount(makeButtonMarkup({ musicId: 1, audioUrl: '/media/music/1/audio' }))
    previewStore.setState({ musicId: 1, status: 'playing' })
    expect(button().getAttribute('aria-label')).toBe('Stop preview')
    expect(button().getAttribute('aria-pressed')).toBe('true')
    button().click()
    expect(previewSlot.stop).toHaveBeenCalled()
    expect(previewSlot.start).not.toHaveBeenCalled()
  })

  it('primes on pointer down and focus, never on hover', () => {
    mount(makeButtonMarkup({ musicId: 1, audioUrl: '/media/music/1/audio' }))
    button().dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
    button().dispatchEvent(new PointerEvent('pointerover', { bubbles: true }))
    expect(previewSlot.start).not.toHaveBeenCalled()
    expect(previewSlot.prime).not.toHaveBeenCalled()

    button().dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
    expect(previewSlot.prime).toHaveBeenCalledTimes(1)

    button().dispatchEvent(new FocusEvent('focusin', { bubbles: true }))
    expect(previewSlot.prime).toHaveBeenCalledTimes(2)
    expect(previewSlot.start).not.toHaveBeenCalled()
  })

  const mountInCard = () => {
    mount(
      `<article data-preview-card>${makeButtonMarkup({ musicId: 1, audioUrl: '/media/music/1/audio' })}</article>`
    )
    return host.querySelector('article') as HTMLElement
  }

  it('primes on card pointerenter and never starts a preview', () => {
    const card = mountInCard()
    card.dispatchEvent(new PointerEvent('pointerenter'))
    expect(previewSlot.prime).toHaveBeenCalledWith(1, {
      audioUrl: '/media/music/1/audio',
      duration: undefined,
    })
    expect(previewSlot.start).not.toHaveBeenCalled()
  })

  it('primes on card focusin and on touchstart', () => {
    const card = mountInCard()
    card.dispatchEvent(new FocusEvent('focusin', { bubbles: true }))
    expect(previewSlot.prime).toHaveBeenCalledTimes(1)
    card.dispatchEvent(new Event('touchstart', { bubbles: true }))
    expect(previewSlot.prime).toHaveBeenCalledTimes(2)
  })

  it('does not prime on intent under Save-Data', () => {
    Object.defineProperty(navigator, 'connection', {
      value: { saveData: true },
      configurable: true,
    })
    const card = mountInCard()
    card.dispatchEvent(new PointerEvent('pointerenter'))
    card.dispatchEvent(new Event('touchstart', { bubbles: true }))
    expect(previewSlot.prime).not.toHaveBeenCalled()
  })

  it('releases an abandoned hover and keeps an active track', () => {
    const card = mountInCard()
    card.dispatchEvent(new PointerEvent('pointerenter'))
    card.dispatchEvent(new PointerEvent('pointerleave'))
    expect(previewSlot.release).toHaveBeenCalledWith(1)

    vi.mocked(previewSlot.release).mockClear()
    previewStore.setState({ musicId: 1, status: 'playing' })
    card.dispatchEvent(new PointerEvent('pointerenter'))
    card.dispatchEvent(new PointerEvent('pointerleave'))
    expect(previewSlot.release).not.toHaveBeenCalled()
  })

  it('keeps the element when a touch pointer leaves before the click', () => {
    const card = mountInCard()
    card.dispatchEvent(new Event('touchstart', { bubbles: true }))
    card.dispatchEvent(
      new PointerEvent('pointerleave', { pointerType: 'touch' })
    )
    expect(previewSlot.release).not.toHaveBeenCalled()
  })

  it('re-primes after its preview ended only while the pointer is on the card', () => {
    const card = mountInCard()
    card.dispatchEvent(new PointerEvent('pointerenter'))
    previewStore.setState({ musicId: 1, status: 'playing' })
    vi.mocked(previewSlot.prime).mockClear()
    previewStore.setState({ status: 'idle' })
    expect(previewSlot.prime).toHaveBeenCalledTimes(1)

    card.dispatchEvent(new PointerEvent('pointerleave'))
    previewStore.setState({ musicId: 1, status: 'playing' })
    vi.mocked(previewSlot.prime).mockClear()
    previewStore.setState({ status: 'idle' })
    expect(previewSlot.prime).not.toHaveBeenCalled()
  })

  it('shows a track that failed twice as unavailable and disabled', () => {
    markPreviewUnavailable(1)
    mount(makeButtonMarkup({ musicId: 1, audioUrl: '/media/music/1/audio' }))
    expect(button().disabled).toBe(true)
    expect(button().getAttribute('aria-label')).toBe('No preview')
  })

  it('explains a failed preview and stays clickable to retry', () => {
    mount(makeButtonMarkup({ musicId: 1, audioUrl: '/media/music/1/audio' }))
    previewStore.setState({ musicId: 1, status: 'error' }, false)
    expect(button().title).toBe('Preview unavailable')
    expect(button().dataset.previewError).toBe('')
    expect(button().getAttribute('aria-pressed')).toBe('false')
    expect(button().disabled).toBe(false)
    expect(button().getAttribute('aria-label')).toBe('Play 30-second preview')
    button().click()
    expect(previewSlot.start).toHaveBeenCalled()
  })

  it('updates only the active button on position ticks', () => {
    mount(
      makeButtonMarkup({ musicId: 1, audioUrl: '/media/music/1/audio' }) +
        makeButtonMarkup({ musicId: 2, audioUrl: '/media/music/2/audio' })
    )
    previewStore.setState({ musicId: 1, status: 'playing', duration: 30 })
    const otherSpy = vi.spyOn(button(2), 'setAttribute')
    previewStore.setState({ position: 15 })
    previewStore.setState({ position: 16 })
    expect(button(1).style.getPropertyValue('--p')).toBe(`${(16 / 30) * 100}%`)
    expect(otherSpy).not.toHaveBeenCalled()
  })

  it('shows the error only on the card that failed', () => {
    mount(makeButtonMarkup({ musicId: 2, audioUrl: '/media/music/2/audio' }))
    previewStore.setState({ musicId: 1, status: 'error' }, false)
    expect(button().title).toBe('')
    expect(button().dataset.previewError).toBeUndefined()
  })
})
