import { isRoutable, resumeContext } from '@player/engines/audio-chain/route'
import { afterEach, describe, expect, it, vi } from 'vitest'

const media = (src: string, currentSrc = '') =>
  ({ src, currentSrc }) as unknown as HTMLMediaElement

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('isRoutable', () => {
  it('accepts no source yet, blobs and paths of this origin', () => {
    expect(isRoutable(media(''))).toBe(true)
    expect(isRoutable(media('blob:https://anidev.app/1'))).toBe(true)
    expect(isRoutable(media('/api/stream/a'))).toBe(true)
  })

  it('compares the origin of a full address, preferring what plays now', () => {
    vi.stubGlobal('location', {
      href: 'https://anidev.app/x',
      origin: 'https://anidev.app',
    })
    expect(isRoutable(media('https://anidev.app/a.mp4'))).toBe(true)
    expect(isRoutable(media('https://cdn.example/a.mp4'))).toBe(false)
    expect(
      isRoutable(media('https://cdn.example/a.mp4', 'https://anidev.app/b'))
    ).toBe(true)
  })

  it('refuses an address that cannot be read', () => {
    vi.stubGlobal('location', { href: 'not a url', origin: 'x' })
    expect(isRoutable(media('http://[bad'))).toBe(false)
  })
})

describe('resumeContext', () => {
  it('is true for a running context without resuming it', async () => {
    const resume = vi.fn()
    expect(await resumeContext({ state: 'running', resume })).toBe(true)
    expect(resume).not.toHaveBeenCalled()
  })

  it('is false before any gesture', async () => {
    vi.stubGlobal('navigator', { userActivation: { hasBeenActive: false } })
    const resume = vi.fn()
    expect(await resumeContext({ state: 'suspended', resume })).toBe(false)
    expect(resume).not.toHaveBeenCalled()
  })

  it('resumes after a gesture, and answers whether it runs', async () => {
    vi.stubGlobal('navigator', { userActivation: { hasBeenActive: true } })
    const context = {
      state: 'suspended',
      resume: vi.fn(async () => {
        context.state = 'running'
      }),
    }
    expect(await resumeContext(context as never)).toBe(true)
    const stuck = { state: 'suspended', resume: vi.fn(async () => {}) }
    expect(await resumeContext(stuck as never)).toBe(false)
  })

  it('gives up on a context that never resumes', async () => {
    vi.useFakeTimers()
    const context = {
      state: 'suspended',
      resume: vi.fn(() => new Promise<void>(() => {})),
    }
    const pending = resumeContext(context as never)
    await vi.advanceTimersByTimeAsync(500)
    expect(await pending).toBe(false)
  })
})
