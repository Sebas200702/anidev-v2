// @vitest-environment happy-dom
/**
 * Next chapter top-up: auto chapters are queued only for a manga item when the
 * automatic upcoming ones run low, from the session list before the page seed.
 *
 * @module domains/player/__tests__/components/use-next-chapter-enqueue
 */
import { useNextChapterEnqueue } from '@player/components/MediaShell/use-next-chapter-enqueue'
import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderHook, unmountAll } from '@player/__tests__/helpers/render-hook'

const m = vi.hoisted(() => ({
  dispatch: vi.fn(),
  pick: vi.fn(),
  isTopUpDue: vi.fn(),
  subscribe: vi.fn(),
  sessionState: { chapters: [] as unknown[] },
  current: { kind: 'manga' } as { kind: string } | undefined,
  queue: {
    items: {} as Record<string, { resourceId: string }>,
    order: [] as string[],
  },
  listener: undefined as ((state: { chapters: unknown[] }) => void) | undefined,
}))
vi.mock('@player/commands', () => ({ dispatch: m.dispatch }))
vi.mock('@player/services/queue', () => ({
  markAuto: (item: unknown) => ({ auto: item }),
}))
vi.mock('@player/services/manga-session', () => ({
  getMangaSession: () => ({
    store: {
      getState: () => m.sessionState,
      subscribe: (listener: typeof m.listener) => {
        m.listener = listener
        return m.subscribe
      },
    },
  }),
}))
vi.mock('@player/stores/use-player-store', () => ({
  useCurrentItem: () => m.current,
  usePlayerStore: (select: (state: unknown) => unknown) =>
    select({ prefs: { queue: { autoNext: ['manga'] } } }),
}))
vi.mock('@player/stores/use-player-store/selectors', () => ({
  selectCurrentItem: () => m.current,
}))
vi.mock('@player/stores/use-player-store/store', () => ({
  playerStore: { getState: () => ({ queue: m.queue }) },
}))
vi.mock('@player/utils/queue-window', () => ({
  countAutoUpcoming: () => 2,
  isTopUpDue: m.isTopUpDue,
}))
vi.mock('@player/utils/next-chapter', () => ({
  pickNextChaptersToEnqueue: m.pick,
}))

beforeEach(() => {
  vi.clearAllMocks()
  m.current = { kind: 'manga' }
  m.sessionState = { chapters: [] }
  m.queue = { items: { a: { resourceId: 'ch-1' } }, order: ['a', 'gone'] }
  m.isTopUpDue.mockReturnValue(true)
  m.pick.mockReturnValue([{ id: 'x' }])
})

// A hook left mounted re-renders after this file's DOM is torn down.
afterEach(unmountAll)

describe('useNextChapterEnqueue', () => {
  it('enqueues the picked chapters marked as automatic', () => {
    const seed = [{ id: 1 }] as never
    renderHook(() => useNextChapterEnqueue('manga-7', seed))
    expect(m.pick).toHaveBeenCalledWith({
      current: m.current,
      chapters: seed,
      queuedResourceIds: ['ch-1'],
      pageMangaId: 'manga-7',
    })
    expect(m.dispatch).toHaveBeenCalledWith({
      type: 'enqueueMany',
      items: [{ auto: { id: 'x' } }],
    })
  })

  it('prefers the chapters of the reader session over the page seed', async () => {
    const session = [{ id: 9 }]
    m.sessionState = { chapters: session }
    renderHook(() => useNextChapterEnqueue('manga-7', [{ id: 1 }] as never))
    await act(async () => {
      await Promise.resolve()
    })
    expect(m.pick.mock.calls.at(-1)?.[0].chapters).toBe(session)
  })

  it('follows session chapter updates and unsubscribes on unmount', async () => {
    const { unmount } = renderHook(() => useNextChapterEnqueue('manga-7'))
    await act(async () => {
      await Promise.resolve()
    })
    const updated = [{ id: 5 }]
    act(() => m.listener?.({ chapters: updated }))
    expect(m.pick.mock.calls.at(-1)?.[0].chapters).toBe(updated)
    unmount()
    expect(m.subscribe).toHaveBeenCalledOnce()
  })

  it('does nothing while enough automatic chapters are upcoming', () => {
    m.isTopUpDue.mockReturnValue(false)
    renderHook(() => useNextChapterEnqueue('manga-7'))
    expect(m.pick).not.toHaveBeenCalled()
  })

  it('does nothing for a non-manga item', () => {
    m.current = { kind: 'episode' }
    renderHook(() => useNextChapterEnqueue('manga-7'))
    expect(m.pick).not.toHaveBeenCalled()
    expect(m.dispatch).not.toHaveBeenCalled()
  })

  it('dispatches nothing when no chapter is left to queue', () => {
    m.pick.mockReturnValue([])
    renderHook(() => useNextChapterEnqueue('manga-7'))
    expect(m.dispatch).not.toHaveBeenCalled()
  })
})
