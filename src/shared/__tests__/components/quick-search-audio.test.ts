// @vitest-environment happy-dom
/**
 * Unit tests for the quick-search theme preview player.
 *
 * @module shared/__tests__/components/quick-search-audio
 */
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { stopAudio, toggleAudio } from '@components/quick-search/render/audio'

const play = vi.fn(() => Promise.resolve())
const pause = vi.fn()
const players: FakeAudio[] = []

class FakeAudio {
  src = ''
  onended: (() => void) | null = null
  play = play
  pause = pause
  constructor() {
    players.push(this)
  }
}

vi.stubGlobal('Audio', FakeAudio)

const makeButton = (source?: string) => {
  const button = document.createElement('button')
  if (source) button.dataset.qsPlay = source
  return button
}

beforeEach(() => {
  stopAudio()
  play.mockClear()
  pause.mockClear()
})

afterAll(() => {
  vi.unstubAllGlobals()
})

describe('quick-search audio', () => {
  it('ignores a button without a source', () => {
    stopAudio()
    toggleAudio(makeButton())
    expect(play).not.toHaveBeenCalled()
  })

  it('plays a source and marks its button pressed', () => {
    const button = makeButton('/a.mp3')
    toggleAudio(button)
    expect(players).toHaveLength(1)
    expect(players[0]?.src).toBe('/a.mp3')
    expect(play).toHaveBeenCalledOnce()
    expect(button.getAttribute('aria-pressed')).toBe('true')
  })

  it('pauses when the playing button is pressed again', () => {
    const button = makeButton('/a.mp3')
    toggleAudio(button)
    toggleAudio(button)
    expect(pause).toHaveBeenCalled()
    expect(button.getAttribute('aria-pressed')).toBe('false')
  })

  it('stops the previous row when another starts, reusing one player', () => {
    const first = makeButton('/a.mp3')
    const second = makeButton('/b.mp3')
    toggleAudio(first)
    toggleAudio(second)
    expect(first.getAttribute('aria-pressed')).toBe('false')
    expect(second.getAttribute('aria-pressed')).toBe('true')
    expect(players).toHaveLength(1)
    expect(players[0]?.src).toBe('/b.mp3')
  })

  it('releases the button when the track ends', () => {
    const button = makeButton('/a.mp3')
    toggleAudio(button)
    players[0]?.onended?.()
    expect(button.getAttribute('aria-pressed')).toBe('false')
  })

  it('disables the button when playback is refused', async () => {
    play.mockImplementationOnce(() => Promise.reject(new Error('blocked')))
    const button = makeButton('/a.mp3')
    toggleAudio(button)
    await vi.waitFor(() => expect(button.disabled).toBe(true))
    expect(button.getAttribute('aria-pressed')).toBe('false')
  })
})
