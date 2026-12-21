// @vitest-environment happy-dom
/**
 * Unit tests for the quick-search theme playback through the player.
 *
 * @module domains/search/__tests__/components/quick-search/quick-search-audio
 */
import { toggleAudio } from '@search/components/quick-search/render/audio'
import { setActiveControls } from '@player/services/coordinator'
import { createInitialState } from '@player/stores/use-player-store/initial'
import { selectCurrentItem } from '@player/stores/use-player-store/selectors'
import { playerStore } from '@player/stores/use-player-store/store'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { goToRoute } = vi.hoisted(() => ({ goToRoute: vi.fn() }))
vi.mock('@player/components/MobileBar/go-to-route', () => ({ goToRoute }))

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

const makeButton = (source?: string, title = 'Yuusha') => {
  const button = document.createElement('button')
  if (source) button.dataset.qsPlay = source
  button.dataset.qsTitle = title
  document.body.append(button)
  return button
}
const setPlayback = (patch: Record<string, unknown>) =>
  playerStore.setState((state) => ({
    playback: { ...state.playback, ...patch },
  }))

beforeEach(() => {
  document.body.innerHTML = ''
  playerStore.setState(createInitialState(), true)
  setActiveControls(controls)
  vi.clearAllMocks()
})

describe('quick-search audio', () => {
  it('ignores a button without a source', () => {
    toggleAudio(makeButton())
    expect(playerStore.getState().queue.order).toHaveLength(0)
  })

  it('plays the track through the player and presses its button', () => {
    const button = makeButton('/media/music/4/audio')
    toggleAudio(button)
    expect(selectCurrentItem(playerStore.getState())).toMatchObject({
      resourceId: 'music:4',
      title: 'Yuusha',
    })
    setPlayback({ status: 'playing' })
    expect(button.getAttribute('aria-pressed')).toBe('true')
  })

  it('opens the song page after starting the track', async () => {
    toggleAudio(makeButton('/media/music/4/audio'))
    await vi.waitFor(() =>
      expect(goToRoute).toHaveBeenCalledWith('/music/4/yuusha')
    )
  })

  it('does not replay the current track when it is pressed again', () => {
    const button = makeButton('/media/music/4/audio')
    toggleAudio(button)
    toggleAudio(button)
    expect(playerStore.getState().queue.order).toHaveLength(1)
  })

  it('moves the pressed state to the row that starts', () => {
    const first = makeButton('/media/music/4/audio')
    const second = makeButton('/media/music/5/audio', 'Haru')
    toggleAudio(first)
    setPlayback({ status: 'playing' })
    toggleAudio(second)
    setPlayback({ status: 'playing' })
    expect(first.getAttribute('aria-pressed')).toBe('false')
    expect(second.getAttribute('aria-pressed')).toBe('true')
  })

  it('enqueues on shift+click without replacing the current track', () => {
    toggleAudio(makeButton('/media/music/4/audio'))
    toggleAudio(makeButton('/media/music/5/audio', 'Haru'), true)
    expect(playerStore.getState().queue.order).toHaveLength(2)
    expect(selectCurrentItem(playerStore.getState())?.resourceId).toBe(
      'music:4'
    )
  })

  it('disables the button of a track that cannot be played', () => {
    const button = makeButton('/media/music/4/audio')
    toggleAudio(button)
    setPlayback({ status: 'error' })
    expect(button.disabled).toBe(true)
  })
})
