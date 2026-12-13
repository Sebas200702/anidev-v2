/**
 * Tests for the lazy Google Cast SDK loader.
 *
 * @module domains/player/__tests__/cast/sdk-loader
 */
import { createSdkLoader } from '@player/cast/backends/sdk-loader'
import { CAST_SDK_URL } from '@player/cast/constants'
import { describe, expect, it, vi } from 'vitest'

const setup = () => {
  const scripts: Array<{ src: string; onerror?: () => void }> = []
  const env = {
    window: {} as Record<string, unknown>,
    appendScript: vi.fn((src: string, onError: () => void) => {
      scripts.push({ src, onerror: onError })
    }),
  }
  return { env, scripts }
}

describe('createSdkLoader', () => {
  it('requests nothing until asked, then loads the SDK from gstatic once', async () => {
    const { env, scripts } = setup()
    const load = createSdkLoader(env, 1000)
    expect(env.appendScript).not.toHaveBeenCalled()
    const first = load()
    const second = load()
    expect(scripts).toHaveLength(1)
    expect(scripts[0]?.src).toBe(CAST_SDK_URL)
    expect(CAST_SDK_URL.startsWith('https://www.gstatic.com/')).toBe(true)
    env.window.cast = { framework: {} }
    env.window.chrome = { cast: {} }
    ;(env.window.__onGCastApiAvailable as (ok: boolean) => void)(true)
    const [a, b] = await Promise.all([first, second])
    expect(a).toBe(b)
    expect(a.cast).toBe(env.window.cast)
  })

  it('rejects when the SDK says it is unavailable and asks again next time', async () => {
    const { env } = setup()
    const load = createSdkLoader(env, 1000)
    const pending = load()
    ;(env.window.__onGCastApiAvailable as (ok: boolean) => void)(false)
    await expect(pending).rejects.toThrow()
    void load().catch(() => undefined)
    expect(env.appendScript).toHaveBeenCalledTimes(2)
  })

  it('rejects when the script fails to load or never answers', async () => {
    const failing = setup()
    const load = createSdkLoader(failing.env, 1000)
    const pending = load()
    failing.scripts[0]?.onerror?.()
    await expect(pending).rejects.toThrow()

    vi.useFakeTimers()
    const slow = setup()
    const timed = createSdkLoader(slow.env, 50)()
    const assertion = expect(timed).rejects.toThrow()
    await vi.advanceTimersByTimeAsync(60)
    await assertion
    vi.useRealTimers()
  })
})
