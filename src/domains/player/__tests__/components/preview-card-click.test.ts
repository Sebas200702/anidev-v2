// @vitest-environment happy-dom
/**
 * Unit tests for the click contract of a music card: the card plays, the
 * small preview button and the links are separate controls.
 *
 * @module domains/player/__tests__/components/preview-card-click
 */
import { initThemePlayer } from '@anime/components/theme-player/script'
import { previewSlot } from '@player/services/preview'
import { createInitialState } from '@player/stores/use-player-store/initial'
import { selectCurrentItem } from '@player/stores/use-player-store/selectors'
import { playerStore } from '@player/stores/use-player-store/store'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { goToRoute } = vi.hoisted(() => ({ goToRoute: vi.fn() }))
vi.mock('@player/components/MobileBar/go-to-route', () => ({ goToRoute }))

const AUDIO = '/media/music/7/audio'
const current = () => selectCurrentItem(playerStore.getState())
let dispose: () => void

beforeEach(() => {
  playerStore.setState(createInitialState(), true)
  document.body.innerHTML = `
    <article data-theme-card data-preview-card>
      <a id="title" href="/anime/1">Yuusha</a>
      <button id="preview" type="button" aria-label="Play 30-second preview"
        aria-pressed="false"></button>
      <a id="store" href="https://example.com">Store</a>
      <a id="card" href="/music/7/play" data-theme-play="${AUDIO}"
        data-theme-title="Yuusha" aria-label="Play Yuusha"></a>
    </article>`
  dispose = initThemePlayer()
})
afterEach(() => {
  dispose()
  vi.restoreAllMocks()
})

const click = (id: string, init: MouseEventInit = {}) => {
  const event = new MouseEvent('click', {
    bubbles: true,
    cancelable: true,
    ...init,
  })
  document.getElementById(id)?.dispatchEvent(event)
  return event
}

describe('music card click', () => {
  beforeEach(() => goToRoute.mockClear())

  it('plays the song now, stops the preview and opens its page', async () => {
    const dismiss = vi.spyOn(previewSlot, 'dismiss')
    const event = click('card')
    expect(event.defaultPrevented).toBe(true)
    await vi.waitFor(() =>
      expect(goToRoute).toHaveBeenCalledWith('/music/7/play')
    )
    expect(current()).toMatchObject({
      kind: 'music',
      payload: { musicId: 7 },
    })
    expect(dismiss).toHaveBeenCalled()
  })

  it('keeps the preview button, the title and the stores out of it', () => {
    const dismiss = vi.spyOn(previewSlot, 'dismiss')
    for (const id of ['preview', 'title', 'store']) click(id)
    expect(current()).toBeUndefined()
    expect(dismiss).not.toHaveBeenCalled()
  })

  it.each([
    ['meta', { metaKey: true }],
    ['ctrl', { ctrlKey: true }],
    ['middle', { button: 1 }],
  ])('leaves a %s click to the browser (new tab)', (_, init) => {
    const event = click('card', init)
    expect(event.defaultPrevented).toBe(false)
    expect(current()).toBeUndefined()
    expect(goToRoute).not.toHaveBeenCalled()
  })

  it('enqueues on shift+click without leaving the page', () => {
    const event = click('card', { shiftKey: true })
    expect(event.defaultPrevented).toBe(true)
    expect(goToRoute).not.toHaveBeenCalled()
  })

  it('is a real link to the song page with the "Play" name', () => {
    const card = document.getElementById('card') as HTMLAnchorElement
    expect(card.tagName).toBe('A')
    expect(card.getAttribute('href')).toBe('/music/7/play')
    expect(card.getAttribute('aria-label')).toBe('Play Yuusha')
    expect(card.querySelector('button, a')).toBeNull()
  })

  it('hovering the card does not start a preview', () => {
    const start = vi.spyOn(previewSlot, 'start')
    const card = document.querySelector('article') as HTMLElement
    for (const type of ['pointerover', 'pointerenter', 'mouseover'])
      card.dispatchEvent(new Event(type, { bubbles: true }))
    vi.useFakeTimers()
    vi.advanceTimersByTime(5000)
    vi.useRealTimers()
    expect(start).not.toHaveBeenCalled()
  })
})
