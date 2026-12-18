// @vitest-environment happy-dom
/**
 * The next-episode card waits the chosen seconds after the end, and asks if
 * the viewer is still there after the chosen number of episodes in a row.
 *
 * @module domains/player/__tests__/components/use-next-card-wait
 */
import { DEFAULT_PREFS } from '@player/constants'
import { playerStore } from '@player/stores/use-player-store/store'
import {
  enterEpisode,
  markAutoAdvance,
  resetChain,
} from '@player/utils/episode-chain'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const playNextEpisode = vi.fn()
vi.mock('@player/components/EpisodeDockBar/next-episode', () => ({
  playNextEpisode: (links: unknown) => playNextEpisode(links),
}))

import { useNextCard } from '@player/components/EpisodeOverlay/use-next-card'
import type { PlaybackStatus } from '@player/types'

;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

const links = { nextHref: '/anime/1/x/episode-2' }
let last: ReturnType<typeof useNextCard> | undefined
const Probe = ({ status }: { status: PlaybackStatus }) => {
  last = useNextCard({
    links: links as never,
    status,
    position: status === 'ended' ? 100 : 95,
    duration: 100,
  })
  return null
}

const setQueuePrefs = (change: Partial<typeof DEFAULT_PREFS.queue>) =>
  playerStore.setState({
    prefs: {
      ...DEFAULT_PREFS,
      queue: { ...DEFAULT_PREFS.queue, ...change },
    },
  })

describe('next card timing', () => {
  let root: ReturnType<typeof createRoot>
  beforeEach(() => {
    vi.useFakeTimers()
    document.body.innerHTML = '<div id="host"></div>'
    root = createRoot(document.getElementById('host') as HTMLElement)
    playNextEpisode.mockClear()
    resetChain()
    last = undefined
  })
  afterEach(() => {
    act(() => root.unmount())
    vi.useRealTimers()
  })

  const playThenEnd = async () => {
    await act(() => root.render(<Probe status="playing" />))
    await act(() => root.render(<Probe status="ended" />))
  }

  it('waits the chosen seconds after the end before the next episode', async () => {
    setQueuePrefs({ waitSeconds: 5, stillThereAfter: 0 })
    await playThenEnd()
    expect(playNextEpisode).not.toHaveBeenCalled()
    await act(() => vi.advanceTimersByTime(4000))
    expect(playNextEpisode).not.toHaveBeenCalled()
    await act(() => vi.advanceTimersByTime(1500))
    expect(playNextEpisode).toHaveBeenCalledTimes(1)
  })

  it('starts at once when it waits no seconds', async () => {
    setQueuePrefs({ waitSeconds: 0, stillThereAfter: 0 })
    await playThenEnd()
    expect(playNextEpisode).toHaveBeenCalledTimes(1)
  })

  it('does not go on when the viewer cancelled the card', async () => {
    setQueuePrefs({ waitSeconds: 5, stillThereAfter: 0 })
    await act(() => root.render(<Probe status="playing" />))
    await act(() => last?.dismiss())
    await act(() => root.render(<Probe status="ended" />))
    await act(() => vi.advanceTimersByTime(8000))
    expect(playNextEpisode).not.toHaveBeenCalled()
  })

  it('goes on while the chain is shorter than the chosen length', async () => {
    setQueuePrefs({ waitSeconds: 0, stillThereAfter: 3 })
    await playThenEnd()
    expect(last?.isAsking).toBe(false)
    expect(playNextEpisode).toHaveBeenCalledTimes(1)
  })

  it('asks instead of going on when the chain reaches the chosen length', async () => {
    setQueuePrefs({ waitSeconds: 0, stillThereAfter: 3 })
    enterEpisode('first')
    markAutoAdvance()
    enterEpisode('second')
    markAutoAdvance()
    await playThenEnd()
    expect(last?.isAsking).toBe(true)
    expect(last?.isAutoNext).toBe(false)
    expect(playNextEpisode).not.toHaveBeenCalled()
  })

  it('goes on once the viewer says they are there, and counts again from one', async () => {
    setQueuePrefs({ waitSeconds: 0, stillThereAfter: 3 })
    enterEpisode('first')
    markAutoAdvance()
    enterEpisode('second')
    markAutoAdvance()
    await playThenEnd()
    await act(() => last?.goNext())
    expect(playNextEpisode).toHaveBeenCalledTimes(1)
    expect(enterEpisode('another')).toBe(1)
  })
})
