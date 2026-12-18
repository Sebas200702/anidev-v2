// @vitest-environment happy-dom
/**
 * The "Next season" notice: labels, live region, countdown and actions.
 *
 * @module domains/player/__tests__/components/queue-end-notice
 */
import { QueueEndNotice } from '@player/components/QueueEndNotice'
import { DEFAULT_PREFS } from '@player/constants'
import {
  cancelPendingNext,
  getPendingNext,
  setPendingNext,
} from '@player/services/queue-end/pending'
import { playerStore } from '@player/stores/use-player-store/store'
import { createEpisodeQueueItem } from '@player/utils/queue-add'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

const send = vi.fn()
let root: ReturnType<typeof createRoot>
const host = () => document.getElementById('host') as HTMLElement

const announce = (kind: 'episode' | 'manga' = 'episode') =>
  act(() =>
    setPendingNext({
      kind,
      title: 'Season 2',
      items: [
        createEpisodeQueueItem({ malId: 9, number: 1, animeTitle: 'S2' }),
      ],
      send,
    })
  )

beforeEach(() => {
  vi.useFakeTimers()
  document.body.innerHTML = '<div id="host"></div>'
  root = createRoot(host())
  send.mockClear()
  playerStore.setState({
    prefs: {
      ...DEFAULT_PREFS,
      queue: { ...DEFAULT_PREFS.queue, waitSeconds: 5 },
    },
  })
})

afterEach(() => {
  act(() => root.unmount())
  cancelPendingNext()
  vi.useRealTimers()
})

describe('QueueEndNotice', () => {
  it('renders nothing without a pending sequel', () => {
    act(() => root.render(<QueueEndNotice kind="episode" />))
    expect(host().innerHTML).toBe('')
  })

  it('names the sequel, counts down and announces politely', () => {
    act(() => root.render(<QueueEndNotice kind="episode" />))
    announce()
    const text = host().textContent ?? ''
    expect(text).toContain('Next season')
    expect(text).toContain('Season 2')
    expect(text).toContain('Play now · 5 s')
    expect(text).toContain('Cancel')
    expect(host().querySelector('[aria-live="polite"]')).not.toBeNull()
  })

  it('ignores a notice of the other kind', () => {
    act(() => root.render(<QueueEndNotice kind="manga" />))
    announce('episode')
    expect(host().innerHTML).toBe('')
  })

  it('queues the sequel when the countdown ends', () => {
    act(() => root.render(<QueueEndNotice kind="episode" />))
    announce()
    act(() => {
      vi.advanceTimersByTime(5200)
    })
    expect(send).toHaveBeenCalledTimes(2)
    expect(getPendingNext()).toBeUndefined()
  })

  it('Play now queues it at once', () => {
    act(() => root.render(<QueueEndNotice kind="episode" />))
    announce()
    const play = [...host().querySelectorAll('button')].find((button) =>
      button.textContent?.includes('Play now')
    )
    act(() => play?.click())
    expect(send).toHaveBeenCalledTimes(2)
  })

  it('Cancel and Escape queue nothing', () => {
    act(() => root.render(<QueueEndNotice kind="episode" />))
    announce()
    const cancel = [...host().querySelectorAll('button')].find(
      (button) => button.textContent === 'Cancel'
    )
    act(() => cancel?.click())
    expect(getPendingNext()).toBeUndefined()
    announce()
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    })
    expect(getPendingNext()).toBeUndefined()
    act(() => {
      vi.advanceTimersByTime(6000)
    })
    expect(send).not.toHaveBeenCalled()
  })

  it('plays at once with no wait', () => {
    playerStore.setState({
      prefs: {
        ...DEFAULT_PREFS,
        queue: { ...DEFAULT_PREFS.queue, waitSeconds: 0 },
      },
    })
    act(() => root.render(<QueueEndNotice kind="episode" />))
    announce()
    act(() => {
      vi.advanceTimersByTime(300)
    })
    expect(send).toHaveBeenCalledTimes(2)
  })
})
