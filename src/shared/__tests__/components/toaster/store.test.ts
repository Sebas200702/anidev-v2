/**
 * Queue and timer rules of the toaster (S1), without a DOM.
 *
 * @module shared/__tests__/components/toaster/store
 */
import { createToastStore } from '@components/toaster/store'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const titles = (store: ReturnType<typeof createToastStore>) =>
  store.items().map((item) => item.title)

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('durations', () => {
  it('closes a toast without action after 4 s', () => {
    const store = createToastStore()
    store.show({ kind: 'success', title: 'Saved' })
    vi.advanceTimersByTime(3999)
    expect(titles(store)).toEqual(['Saved'])
    vi.advanceTimersByTime(1)
    expect(titles(store)).toEqual([])
  })

  it('gives a toast with an action 8 s', () => {
    const store = createToastStore()
    store.show({
      kind: 'removed',
      title: 'Removed',
      action: { label: 'Undo', run: vi.fn() },
    })
    vi.advanceTimersByTime(7999)
    expect(titles(store)).toEqual(['Removed'])
    vi.advanceTimersByTime(1)
    expect(titles(store)).toEqual([])
  })

  it('keeps errors and working toasts until something ends them', () => {
    const store = createToastStore()
    store.show({ kind: 'error', title: 'Failed' })
    store.show({ kind: 'working', title: 'Saving' })
    vi.advanceTimersByTime(600_000)
    expect(titles(store)).toEqual(['Failed', 'Saving'])
  })

  it('takes an explicit duration', () => {
    const store = createToastStore()
    store.show({ kind: 'info', title: 'Short', duration: 100 })
    vi.advanceTimersByTime(100)
    expect(titles(store)).toEqual([])
  })
})

describe('pause', () => {
  it('stops the timers while hovered or focused, then resumes them', () => {
    const store = createToastStore()
    const id = store.show({ kind: 'success', title: 'Saved' })
    vi.advanceTimersByTime(1000)
    store.pause('hover')
    store.pause('focus')
    vi.advanceTimersByTime(60_000)
    expect(store.remaining(id)).toBe(3000)
    store.resume('hover')
    vi.advanceTimersByTime(60_000)
    expect(titles(store)).toEqual(['Saved'])
    store.resume('focus')
    vi.advanceTimersByTime(2999)
    expect(titles(store)).toEqual(['Saved'])
    vi.advanceTimersByTime(1)
    expect(titles(store)).toEqual([])
    expect(store.isPaused()).toBe(false)
  })

  it('starts a toast paused when it arrives during a pause', () => {
    const store = createToastStore()
    store.show({ kind: 'success', title: 'One' })
    store.pause('hover')
    store.show({ kind: 'success', title: 'Two' })
    vi.advanceTimersByTime(60_000)
    expect(titles(store)).toEqual(['One', 'Two'])
  })

  it('forgets the pause once no toast is left', () => {
    const store = createToastStore()
    const id = store.show({ kind: 'success', title: 'One' })
    store.pause('hover')
    store.dismiss(id)
    expect(store.isPaused()).toBe(false)
  })
})

describe('queue', () => {
  it('shows at most 3 and drops the oldest first', () => {
    const store = createToastStore()
    for (const title of ['a', 'b', 'c', 'd']) {
      store.show({ kind: 'info', title })
    }
    expect(titles(store)).toEqual(['b', 'c', 'd'])
  })

  it('replaces the toast with the same id in place and restarts it', () => {
    const store = createToastStore()
    store.show({ id: 'save', kind: 'working', title: 'Saving' })
    store.show({ kind: 'error', title: 'Other' })
    const before = store.items()[0]?.revision ?? 0
    store.show({ id: 'save', kind: 'success', title: 'Saved' })
    expect(titles(store)).toEqual(['Saved', 'Other'])
    expect(store.items()[0]?.revision).toBeGreaterThan(before)
    vi.advanceTimersByTime(4000)
    expect(titles(store)).toEqual(['Other'])
  })

  it('returns distinct ids and notifies subscribers', () => {
    const store = createToastStore()
    const listener = vi.fn()
    const stop = store.subscribe(listener)
    const first = store.show({ kind: 'info', title: 'a' })
    expect(store.show({ kind: 'info', title: 'b' })).not.toBe(first)
    expect(listener).toHaveBeenCalledTimes(2)
    stop()
    store.dismiss(first)
    expect(listener).toHaveBeenCalledTimes(2)
  })
})

describe('action', () => {
  it('runs once and closes at once', () => {
    const store = createToastStore()
    const run = vi.fn(() => new Promise<void>(() => {}))
    const id = store.show({
      kind: 'error',
      title: 'Failed',
      action: { label: 'Retry', run },
    })
    store.run(id)
    store.run(id)
    expect(run).toHaveBeenCalledTimes(1)
    expect(titles(store)).toEqual([])
  })

  it('handles a run that rejects or throws', async () => {
    const log = vi.fn()
    vi.stubGlobal('reportError', log)
    const store = createToastStore()
    const reject = store.show({
      kind: 'info',
      title: 'a',
      action: { label: 'Go', run: () => Promise.reject(new Error('no')) },
    })
    const fail = store.show({
      kind: 'info',
      title: 'b',
      action: {
        label: 'Go',
        run: () => {
          throw new Error('sync')
        },
      },
    })
    store.run(reject)
    store.run(fail)
    await vi.runAllTimersAsync()
    expect(log).toHaveBeenCalledTimes(2)
    vi.unstubAllGlobals()
  })
})

describe('optional toasts', () => {
  const action = { label: 'Undo', run: vi.fn() }
  const fill = (first: 'action' | 'error' | 'plain') => {
    const store = createToastStore()
    store.show({
      kind: first === 'error' ? 'error' : 'info',
      title: 'one',
      action: first === 'action' ? action : undefined,
    })
    store.show({ kind: 'info', title: 'two' })
    store.show({ kind: 'info', title: 'three' })
    return store
  }
  const news = { kind: 'info', title: 'news', isOptional: true } as const

  it.each(['action', 'error'] as const)(
    'is left out when it would push out an %s',
    (first) => {
      const store = fill(first)
      store.show(news)
      expect(titles(store)).toEqual(['one', 'two', 'three'])
    }
  )

  it('pushes out a plain toast', () => {
    const store = fill('plain')
    store.show(news)
    expect(titles(store)).toEqual(['two', 'three', 'news'])
  })

  it('updates itself in place when it is already shown', () => {
    const store = createToastStore()
    store.show({ kind: 'error', title: 'one' })
    store.show({ ...news, id: 'a' })
    store.show({ kind: 'info', title: 'two' })
    store.show({ ...news, id: 'a', title: 'newer' })
    expect(titles(store)).toEqual(['one', 'newer', 'two'])
  })
})
