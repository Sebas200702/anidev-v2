// @vitest-environment happy-dom
/**
 * Unit tests for the theme play buttons driven by the unified player.
 *
 * @module domains/anime/__tests__/components/theme-player-script
 */
import { initThemePlayer } from '@anime/components/theme-player/script'
import { setActiveControls } from '@player/services/coordinator'
import { createInitialState } from '@player/stores/use-player-store/initial'
import { selectCurrentItem } from '@player/stores/use-player-store/selectors'
import { playerStore } from '@player/stores/use-player-store/store'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { goToRoute } = vi.hoisted(() => ({ goToRoute: vi.fn() }))
vi.mock('@player/components/MobileBar/go-to-route', () => ({ goToRoute }))

const A = '/media/music/1/audio'
const B = '/media/music/2/audio'

const buttons = (source: string) => [
  ...document.querySelectorAll<HTMLButtonElement>(
    `[data-theme-play="${source}"]`
  ),
]
const click = (element: Element, init: MouseEventInit = {}) =>
  element.dispatchEvent(new MouseEvent('click', { bubbles: true, ...init }))
const card = (id: string) => document.getElementById(id) as HTMLElement
const state = () => playerStore.getState()
const setPlayback = (patch: Partial<ReturnType<typeof state>['playback']>) =>
  playerStore.setState((current) => ({
    playback: { ...current.playback, ...patch },
  }))

const controls = {
  play: vi.fn(),
  pause: vi.fn(),
  toggle: vi.fn(),
  seek: vi.fn(),
  setVolume: vi.fn(),
  setRate: vi.fn(),
  setCaptions: vi.fn(),
  retry: vi.fn(),
}
let dispose: () => void

beforeEach(() => {
  playerStore.setState(createInitialState(), true)
  setActiveControls(controls)
  vi.clearAllMocks()
  document.body.innerHTML = `
    <article id="grid" data-theme-card>
      <button data-theme-play="${A}" data-theme-title="Yuusha"
        data-theme-artist="YOASOBI" data-theme-cover="/c.jpg"><svg id="icon"></svg></button>
      <span data-theme-time="1:30">1:30</span>
    </article>
    <div id="list" data-theme-card>
      <button data-theme-play="${A}"></button>
    </div>
    <button data-theme-play="${B}" aria-label="Play Haru"></button>
    <button id="empty" data-theme-play=""></button>
    <button id="foreign" data-theme-play="song.mp3"></button>
  `
  dispose = initThemePlayer()
})

afterEach(() => {
  dispose()
  setActiveControls(undefined)
})

describe('initThemePlayer', () => {
  it('plays the track through the player with the button labels', () => {
    click(document.getElementById('icon') as Element)
    expect(selectCurrentItem(state())).toMatchObject({
      resourceId: 'music:1',
      title: 'Yuusha',
      subtitle: 'YOASOBI',
      artworkUrl: '/c.jpg',
    })
  })

  it('falls back to the aria-label when there is no title', () => {
    click(buttons(B)[0])
    expect(selectCurrentItem(state())?.title).toBe('Play Haru')
  })

  it('enqueues on shift+click and keeps the current track', () => {
    click(buttons(A)[0])
    click(buttons(B)[0], { shiftKey: true })
    expect(state().queue.order).toHaveLength(2)
    expect(selectCurrentItem(state())?.resourceId).toBe('music:1')
  })

  it('does not replay the current track: it only opens its page', async () => {
    click(buttons(A)[0])
    click(buttons(A)[1])
    expect(state().queue.order).toHaveLength(1)
    await vi.waitFor(() => expect(goToRoute).toHaveBeenCalledTimes(2))
    expect(goToRoute).toHaveBeenLastCalledWith('/music/1')
  })

  it('presses every twin of the playing track', () => {
    click(buttons(A)[0])
    setPlayback({ status: 'playing' })
    for (const twin of buttons(A))
      expect(twin.getAttribute('aria-pressed')).toBe('true')
    expect(buttons(B)[0].getAttribute('aria-pressed')).toBe('false')
    setPlayback({ status: 'paused' })
    expect(buttons(A)[0].getAttribute('aria-pressed')).toBe('false')
  })

  it('reports progress on the cards and restores the clock', () => {
    click(buttons(A)[0])
    setPlayback({
      status: 'playing',
      durationSeconds: 60,
      positionAt: { position: 15, wallClock: Date.now() },
    })
    expect(card('grid').style.getPropertyValue('--theme-progress')).toBe('25%')
    expect(card('list').style.getPropertyValue('--theme-progress')).toBe('25%')
    const clock = card('grid').querySelector('[data-theme-time]')
    expect(clock?.textContent).toBe('0:15')
    click(buttons(B)[0])
    expect(clock?.textContent).toBe('1:30')
    expect(card('grid').style.getPropertyValue('--theme-progress')).toBe('0%')
  })

  it('disables every twin of a track that cannot be played', () => {
    click(buttons(A)[0])
    setPlayback({ status: 'error' })
    for (const twin of buttons(A)) {
      expect(twin.disabled).toBe(true)
      expect(twin.getAttribute('aria-label')).toBe('Playback unavailable')
    }
    expect(buttons(B)[0].disabled).toBe(false)
  })

  it('ignores sourceless buttons, foreign urls and stray clicks', () => {
    click(document.getElementById('empty') as Element)
    click(document.getElementById('foreign') as Element)
    click(document.body)
    expect(state().queue.order).toHaveLength(0)
  })

  it('replaces the previous listener and stops on dispose', () => {
    const second = initThemePlayer()
    click(buttons(A)[0])
    expect(state().queue.order).toHaveLength(1)
    second()
    click(buttons(B)[0])
    expect(state().queue.order).toHaveLength(1)
  })
})

describe('a play link under the client router', () => {
  it('cancels the click before a router already listening sees it', () => {
    dispose()
    let isLeftToRouter: boolean | undefined
    const router = (event: Event) => {
      isLeftToRouter = !event.defaultPrevented
    }
    // The router subscribes first, as it does in the built page.
    document.addEventListener('click', router)
    dispose = initThemePlayer()
    click(card('icon'), { cancelable: true })
    document.removeEventListener('click', router)
    expect(isLeftToRouter).toBe(false)
  })
})
