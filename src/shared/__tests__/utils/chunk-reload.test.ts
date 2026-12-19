// @vitest-environment happy-dom
/**
 * Unit tests for stale-chunk reload recovery utilities.
 *
 * @module shared/__tests__/utils/chunk-reload
 */
import {
  CHUNK_RELOAD_COOLDOWN_MS,
  CHUNK_RELOAD_STORAGE_KEY,
  installChunkReloadGuard,
  isChunkLoadError,
  tryChunkReload,
} from '@utils/chunk-reload'
import { describe, expect, it, vi } from 'vitest'

function createMemoryStorage() {
  const store = new Map<string, string>()
  return {
    getItem: vi.fn((key: string) => store.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => {
      store.set(key, value)
    }),
  }
}

describe('isChunkLoadError', () => {
  it.each([
    [
      'Chromium dynamic import',
      new TypeError(
        'Failed to fetch dynamically imported module: https://anidev.app/_astro/chunk.js'
      ),
    ],
    [
      'Safari/WebKit module script',
      new TypeError('Importing a module script failed.'),
    ],
    [
      'Firefox dynamic import',
      new TypeError(
        'error loading dynamically imported module: https://anidev.app/_astro/chunk.js'
      ),
    ],
    [
      'Vite CSS preload',
      new Error('Unable to preload CSS for /_astro/style.css'),
    ],
    ['plain string message', 'Failed to fetch dynamically imported module'],
    ['error-like object', { message: 'Importing a module script failed.' }],
  ])('returns true for %s', (_label, error) => {
    expect(isChunkLoadError(error)).toBe(true)
  })

  it.each([
    ['unrelated Error', new Error('Network timeout')],
    ['TypeError unrelated', new TypeError('Cannot read properties of null')],
    ['null', null],
    ['undefined', undefined],
    ['number', 42],
    ['empty string', ''],
    ['unrelated string', 'Something went wrong'],
    ['empty object', {}],
    ['non-string message', { message: 123 }],
  ])('returns false for %s', (_label, error) => {
    expect(isChunkLoadError(error)).toBe(false)
  })
})

describe('tryChunkReload', () => {
  it('reloads once and records the timestamp in storage', () => {
    const storage = createMemoryStorage()
    const reload = vi.fn()
    const now = () => 100_000

    const didReload = tryChunkReload({ storage, reload, now })

    expect(didReload).toBe(true)
    expect(reload).toHaveBeenCalledTimes(1)
    expect(storage.setItem).toHaveBeenCalledWith(
      CHUNK_RELOAD_STORAGE_KEY,
      '100000'
    )
  })

  it('blocks reload within the cooldown window', () => {
    const storage = createMemoryStorage()
    const reload = vi.fn()
    let time = 100_000
    const now = () => time

    expect(tryChunkReload({ storage, reload, now })).toBe(true)

    time += CHUNK_RELOAD_COOLDOWN_MS - 1
    expect(tryChunkReload({ storage, reload, now })).toBe(false)
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('allows reload again once the cooldown has elapsed', () => {
    const storage = createMemoryStorage()
    const reload = vi.fn()
    let time = 100_000
    const now = () => time

    expect(tryChunkReload({ storage, reload, now })).toBe(true)

    time += CHUNK_RELOAD_COOLDOWN_MS
    expect(tryChunkReload({ storage, reload, now })).toBe(true)
    expect(reload).toHaveBeenCalledTimes(2)
    expect(storage.setItem).toHaveBeenLastCalledWith(
      CHUNK_RELOAD_STORAGE_KEY,
      String(100_000 + CHUNK_RELOAD_COOLDOWN_MS)
    )
  })

  it('reloads gracefully when storage throws', () => {
    const storage = {
      getItem: vi.fn(() => {
        throw new Error('SecurityError')
      }),
      setItem: vi.fn(() => {
        throw new Error('QuotaExceededError')
      }),
    }
    const reload = vi.fn()

    expect(tryChunkReload({ storage, reload, now: () => 50_000 })).toBe(true)
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('allows reload on backwards clock skew (now < lastTime)', () => {
    const storage = createMemoryStorage()
    const reload = vi.fn()
    let time = 100_000
    const now = () => time

    expect(tryChunkReload({ storage, reload, now })).toBe(true)

    time = 90_000
    expect(tryChunkReload({ storage, reload, now })).toBe(true)
    expect(reload).toHaveBeenCalledTimes(2)
    expect(storage.setItem).toHaveBeenLastCalledWith(
      CHUNK_RELOAD_STORAGE_KEY,
      '90000'
    )
  })

  it('returns false safely in SSR when window is undefined and no reload dep is given', () => {
    vi.stubGlobal('window', undefined)
    try {
      expect(tryChunkReload()).toBe(false)
    } finally {
      vi.unstubAllGlobals()
    }
  })
})

describe('installChunkReloadGuard', () => {
  it('handles vite:preloadError and prevents default when reload triggers', () => {
    const target = new EventTarget()
    const onReload = vi.fn(() => true)
    const cleanup = installChunkReloadGuard({
      target: target as unknown as Pick<
        Window,
        'addEventListener' | 'removeEventListener'
      >,
      onReload,
    })

    const event = new Event('vite:preloadError', { cancelable: true })
    target.dispatchEvent(event)

    expect(onReload).toHaveBeenCalledTimes(1)
    expect(event.defaultPrevented).toBe(true)

    cleanup()
  })

  it('does not prevent default on vite:preloadError when reload is blocked', () => {
    const target = new EventTarget()
    const onReload = vi.fn(() => false)
    const cleanup = installChunkReloadGuard({
      target: target as unknown as Pick<
        Window,
        'addEventListener' | 'removeEventListener'
      >,
      onReload,
    })

    const event = new Event('vite:preloadError', { cancelable: true })
    target.dispatchEvent(event)

    expect(onReload).toHaveBeenCalledTimes(1)
    expect(event.defaultPrevented).toBe(false)

    cleanup()
  })

  it('handles unhandledrejection for chunk load errors', () => {
    const target = new EventTarget()
    const onReload = vi.fn(() => true)
    const cleanup = installChunkReloadGuard({
      target: target as unknown as Pick<
        Window,
        'addEventListener' | 'removeEventListener'
      >,
      onReload,
    })

    const event = new Event('unhandledrejection', { cancelable: true })
    Object.defineProperty(event, 'reason', {
      value: new TypeError(
        'Failed to fetch dynamically imported module: /_astro/foo.js'
      ),
    })
    target.dispatchEvent(event)

    expect(onReload).toHaveBeenCalledTimes(1)
    expect(event.defaultPrevented).toBe(true)

    cleanup()
  })

  it('ignores unhandledrejection for unrelated errors', () => {
    const target = new EventTarget()
    const onReload = vi.fn(() => true)
    const cleanup = installChunkReloadGuard({
      target: target as unknown as Pick<
        Window,
        'addEventListener' | 'removeEventListener'
      >,
      onReload,
    })

    const event = new Event('unhandledrejection', { cancelable: true })
    Object.defineProperty(event, 'reason', {
      value: new Error('Regular API failure'),
    })
    target.dispatchEvent(event)

    expect(onReload).not.toHaveBeenCalled()
    expect(event.defaultPrevented).toBe(false)

    cleanup()
  })

  it('removes both listeners on cleanup', () => {
    const target = new EventTarget()
    const onReload = vi.fn(() => true)
    const cleanup = installChunkReloadGuard({
      target: target as unknown as Pick<
        Window,
        'addEventListener' | 'removeEventListener'
      >,
      onReload,
    })

    cleanup()

    const preloadEvent = new Event('vite:preloadError', { cancelable: true })
    target.dispatchEvent(preloadEvent)

    const rejectionEvent = new Event('unhandledrejection', { cancelable: true })
    Object.defineProperty(rejectionEvent, 'reason', {
      value: new TypeError('Importing a module script failed.'),
    })
    target.dispatchEvent(rejectionEvent)

    expect(onReload).not.toHaveBeenCalled()
    expect(preloadEvent.defaultPrevented).toBe(false)
    expect(rejectionEvent.defaultPrevented).toBe(false)
  })
})
