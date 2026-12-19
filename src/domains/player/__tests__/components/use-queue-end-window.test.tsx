// @vitest-environment happy-dom
/**
 * The last episode's "Next season" notice: shown before the end, the sequel
 * plays the moment the video ends.
 *
 * @module domains/player/__tests__/components/use-queue-end-window
 */
import { useEpisodeQueueEnd } from '@player/components/EpisodeOverlay/use-queue-end'
import { DEFAULT_PREFS } from '@player/constants'
import {
  cancelPendingNext,
  getPendingNext,
} from '@player/services/queue-end/pending'
import { playerStore } from '@player/stores/use-player-store/store'
import type { PlaybackStatus } from '@player/types'
import { createEpisodeQueueItem } from '@player/utils/queue-add'
import { act, useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { run } from '@player/__tests__/helpers/queue'
import { renderHook, unmountAll } from '@player/__tests__/helpers/render-hook'

const m = vi.hoisted(() => ({
  send: vi.fn(),
  findSequel: vi.fn(),
  runQueueEnd: vi.fn(),
}))
vi.mock('@player/commands', () => ({ dispatch: m.send }))
vi.mock('@player/services/queue-end', async () => ({
  ...(await vi.importActual<object>('@player/services/queue-end/pending')),
  findSequel: m.findSequel,
  runQueueEnd: m.runQueueEnd,
}))

const DURATION = 1440
const sequel = {
  kind: 'episode' as const,
  title: 'Season 2',
  items: [createEpisodeQueueItem({ malId: 9, number: 1, animeTitle: 'S2' })],
}
const input = {
  status: 'playing' as PlaybackStatus,
  position: 0,
  chapters: [] as { title: string; start: number; end: number }[],
}
let force = () => {}

const mount = () =>
  renderHook(() => {
    const [, setN] = useState(0)
    force = () => setN((n) => n + 1)
    useEpisodeQueueEnd(
      {} as never,
      input.status,
      input.position,
      DURATION,
      input.chapters
    )
  })

const at = async (position: number, status: PlaybackStatus = 'playing') => {
  input.position = position
  input.status = status
  await act(async () => force())
}

beforeEach(() => {
  m.send.mockReset()
  m.runQueueEnd.mockReset()
  m.findSequel.mockReset().mockResolvedValue(sequel)
  input.status = 'playing'
  input.position = 0
  input.chapters = []
  playerStore.setState({
    prefs: {
      ...DEFAULT_PREFS,
      queue: { ...DEFAULT_PREFS.queue, onEnd: 'next', waitSeconds: 10 },
    },
    queue: run([
      {
        type: 'enqueue',
        item: createEpisodeQueueItem({
          malId: 1,
          number: 12,
          animeTitle: 'S1',
        }),
      },
    ]),
  })
})

afterEach(() => {
  unmountAll()
  cancelPendingNext()
})

describe('last episode with Next season', () => {
  it('looks the sequel up ahead, once, and queues nothing yet', async () => {
    mount()
    await at(100)
    expect(m.findSequel).not.toHaveBeenCalled()
    await at(DURATION - 20)
    await at(DURATION - 19)
    expect(m.findSequel).toHaveBeenCalledTimes(1)
    expect(m.send).not.toHaveBeenCalled()
  })

  it('shows the notice at duration minus the wait, not before', async () => {
    mount()
    await at(DURATION - 20)
    expect(getPendingNext()).toBeUndefined()
    await at(DURATION - 11)
    expect(getPendingNext()).toBeUndefined()
    await at(DURATION - 10)
    expect(getPendingNext()?.title).toBe('Season 2')
    expect(getPendingNext()?.timing?.seconds).toBe(10)
    await at(DURATION - 4)
    expect(getPendingNext()?.timing?.seconds).toBe(4)
    expect(m.send).not.toHaveBeenCalled()
  })

  it('starts from the ending segment when it is known', async () => {
    input.chapters = [{ title: 'Ending', start: 1300, end: DURATION }]
    mount()
    await at(1290)
    await at(1299)
    expect(getPendingNext()).toBeUndefined()
    await at(1300)
    expect(getPendingNext()?.title).toBe('Season 2')
  })

  it('plays the sequel at once when the video ends', async () => {
    mount()
    await at(DURATION - 5)
    await at(DURATION, 'ended')
    expect(m.send.mock.calls.map(([c]) => c.type)).toEqual([
      'enqueueMany',
      'next',
    ])
    expect(getPendingNext()).toBeUndefined()
  })

  it('cancel hides it and the end queues nothing', async () => {
    mount()
    await at(DURATION - 5)
    act(() => cancelPendingNext())
    await at(DURATION - 4)
    expect(getPendingNext()).toBeUndefined()
    await at(DURATION, 'ended')
    expect(m.send).not.toHaveBeenCalled()
    expect(m.runQueueEnd).not.toHaveBeenCalled()
  })

  it('seeking back hides it and re-entering shows it again', async () => {
    mount()
    await at(DURATION - 5)
    expect(getPendingNext()).toBeDefined()
    await at(DURATION - 100)
    expect(getPendingNext()).toBeUndefined()
    await at(DURATION - 3)
    expect(getPendingNext()).toBeDefined()
  })

  it('falls back to similar when there is no sequel', async () => {
    m.findSequel.mockResolvedValue(undefined)
    mount()
    await at(DURATION - 5)
    expect(getPendingNext()).toBeUndefined()
    await at(DURATION, 'ended')
    expect(m.runQueueEnd).toHaveBeenCalledWith(
      'similar',
      expect.objectContaining({ kind: 'episode' })
    )
  })

  it('leaves the other choices to the end', async () => {
    playerStore.setState({
      prefs: {
        ...DEFAULT_PREFS,
        queue: { ...DEFAULT_PREFS.queue, onEnd: 'exit' },
      },
    })
    mount()
    await at(DURATION - 5)
    expect(m.findSequel).not.toHaveBeenCalled()
    await at(DURATION, 'ended')
    expect(m.runQueueEnd).toHaveBeenCalledWith('exit', expect.anything())
  })
})
