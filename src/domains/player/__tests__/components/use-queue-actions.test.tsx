// @vitest-environment happy-dom
/**
 * Queue column actions: every handler dispatches the matching command.
 *
 * @module domains/player/__tests__/components/use-queue-actions
 */
import { useQueueActions } from '@player/components/QueueColumn/use-queue-actions'
import { act } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderHook } from '@player/__tests__/helpers/render-hook'

const m = vi.hoisted(() => ({
  dispatch: vi.fn(),
  followItem: vi.fn(),
  removeFromQueue: vi.fn(),
  clearUpNext: vi.fn(),
  clearHistory: vi.fn(),
  state: {
    queue: {
      cursor: 0,
      playOrder: ['now', 'a', 'b', 'c'],
      items: { a: { title: 'Alpha' }, b: { title: 'Beta' } } as Record<
        string,
        { title: string }
      >,
      shuffle: { enabled: false },
      repeat: 'off' as 'off' | 'all' | 'one',
    },
    prefs: { crossfadeSeconds: 0 },
  },
  setState: vi.fn(),
}))
vi.mock('@player/commands', () => ({
  dispatch: m.dispatch,
  removeFromQueue: m.removeFromQueue,
  clearUpNext: m.clearUpNext,
  clearHistory: m.clearHistory,
}))
vi.mock('@player/components/QueueColumn/follow-item', () => ({
  followItem: m.followItem,
}))
vi.mock('@player/stores/use-player-store/store', () => ({
  playerStore: {
    getState: () => m.state,
    setState: (update: (s: typeof m.state) => Partial<typeof m.state>) => {
      m.setState(update)
      Object.assign(m.state, update(m.state))
    },
  },
}))

const setup = () => renderHook(useQueueActions)

beforeEach(() => {
  vi.clearAllMocks()
  m.state.queue.repeat = 'off'
  m.state.queue.shuffle.enabled = false
})

describe('useQueueActions', () => {
  it('jumps to a row and scrolls the queue to it', async () => {
    const { result } = setup()
    act(() => result.current.actions.onSelect('a'))
    expect(m.dispatch).toHaveBeenCalledWith({ type: 'jumpTo', uid: 'a' })
    await vi.waitFor(() => expect(m.followItem).toHaveBeenCalledWith('a'))
  })

  it('removes, and plays next at the head of the upcoming list', () => {
    const { result } = setup()
    act(() => result.current.actions.onRemove('b'))
    expect(m.removeFromQueue).toHaveBeenCalledWith('b')
    act(() => result.current.actions.onPlayNext('c'))
    expect(m.dispatch).toHaveBeenCalledWith({
      type: 'move',
      uid: 'c',
      toIndex: 1,
    })
  })

  it('moves to an upcoming index offset by the cursor', () => {
    const { result } = setup()
    act(() => result.current.actions.onMove('c', 2))
    expect(m.dispatch).toHaveBeenCalledWith({
      type: 'move',
      uid: 'c',
      toIndex: 3,
    })
  })

  it('keyboard move dispatches and announces the new position', () => {
    const { result } = setup()
    act(() => result.current.actions.onKeyMove('a', 'ArrowDown'))
    expect(m.dispatch).toHaveBeenCalledWith({
      type: 'move',
      uid: 'a',
      toIndex: 2,
    })
    expect(result.current.announcement).toBe('Alpha moved to position 2 of 3')
  })

  it('keyboard move stops at the list edges', () => {
    const { result } = setup()
    act(() => result.current.actions.onKeyMove('a', 'ArrowUp'))
    act(() => result.current.actions.onKeyMove('c', 'ArrowDown'))
    expect(m.dispatch).not.toHaveBeenCalled()
    expect(result.current.announcement).toBe('')
  })

  it('asks to clear by the button that was pressed', () => {
    const { result } = setup()
    const anchor = document.createElement('button')
    act(() => result.current.actions.onClear(anchor))
    expect(m.clearUpNext).toHaveBeenCalledWith(anchor)
    act(() => result.current.actions.onClearHistory(anchor))
    expect(m.clearHistory).toHaveBeenCalledWith(anchor)
  })

  it('toggles shuffle', () => {
    const { result } = setup()
    act(() => result.current.actions.onShuffle())
    expect(m.dispatch).toHaveBeenLastCalledWith({
      type: 'setShuffle',
      enabled: true,
    })
    m.state.queue.shuffle.enabled = true
    act(() => result.current.actions.onShuffle())
    expect(m.dispatch).toHaveBeenLastCalledWith({
      type: 'setShuffle',
      enabled: false,
    })
  })

  it.each([
    ['off', 'all'],
    ['all', 'one'],
    ['one', 'off'],
  ] as const)('repeat cycles %s to %s', (from, to) => {
    m.state.queue.repeat = from
    const { result } = setup()
    act(() => result.current.actions.onRepeat())
    expect(m.dispatch).toHaveBeenCalledWith({ type: 'setRepeat', mode: to })
  })

  it('stores the crossfade length in the prefs', () => {
    const { result } = setup()
    act(() => result.current.actions.onCrossfade(6))
    expect(m.state.prefs.crossfadeSeconds).toBe(6)
  })
})
