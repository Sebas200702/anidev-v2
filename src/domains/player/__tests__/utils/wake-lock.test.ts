/**
 * @module domains/player/__tests__/utils/wake-lock
 */
import { createWakeLock } from '@player/utils/wake-lock'
import { describe, expect, it, vi } from 'vitest'

const setup = (visibility: 'visible' | 'hidden' = 'visible') => {
  const doc = Object.assign(new EventTarget(), {
    visibilityState: visibility as DocumentVisibilityState,
  })
  const release = vi.fn(async () => {})
  const request = vi.fn(async () => ({ release }))
  const lock = createWakeLock({ request, doc })
  return { doc, request, release, lock }
}
const flush = () => new Promise((resolve) => setTimeout(resolve, 0))

describe('wake lock', () => {
  it('keeps the screen awake while held and lets it go on release', async () => {
    const { request, release, lock } = setup()
    lock.hold()
    await flush()
    expect(request).toHaveBeenCalledWith('screen')
    lock.release()
    expect(release).toHaveBeenCalledTimes(1)
  })

  it('asks again when the tab comes back, since the browser let it go', async () => {
    const { doc, request, lock } = setup()
    lock.hold()
    await flush()
    doc.visibilityState = 'hidden'
    doc.dispatchEvent(new Event('visibilitychange'))
    doc.visibilityState = 'visible'
    doc.dispatchEvent(new Event('visibilitychange'))
    await flush()
    expect(request).toHaveBeenCalledTimes(2)
  })

  it('holds nothing where the browser has no wake lock', async () => {
    const doc = Object.assign(new EventTarget(), {
      visibilityState: 'visible' as DocumentVisibilityState,
    })
    expect(() => createWakeLock({ doc }).hold()).not.toThrow()
  })

  it('releases a lock that arrives after it was let go', async () => {
    const { release, lock } = setup()
    lock.hold()
    lock.release()
    await flush()
    expect(release).toHaveBeenCalledTimes(1)
  })
})
