// @vitest-environment happy-dom
/**
 * Unit tests for buffering preview audio ahead of a click.
 *
 * @module domains/player/__tests__/services/preview-priming
 */
import {
  PREVIEW_PRIME_MAX,
  createPreviewPrimer,
  observePreviewTarget,
} from '@player/services/preview'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FakeAudio } from '@player/__tests__/helpers/audio'

const discard = vi.fn()
let created: FakeAudio[]
const build = () => {
  const audio = new FakeAudio()
  created.push(audio)
  return audio as unknown as HTMLAudioElement
}

beforeEach(() => {
  created = []
  discard.mockClear()
})

describe('preview primer', () => {
  it('buffers a track once and hands the same element to take', () => {
    const primer = createPreviewPrimer(build, discard)
    primer.prime(1)
    primer.prime(1)
    expect(created).toHaveLength(1)
    expect(primer.take(1)).toBe(created[0])
    expect(created[0].play).not.toHaveBeenCalled()
  })

  it('keeps at most `max` elements and drops the least recent', () => {
    const primer = createPreviewPrimer(build, discard, 3)
    for (const id of [1, 2, 3]) primer.prime(id)
    primer.prime(1)
    primer.prime(4)
    expect(discard).toHaveBeenCalledTimes(1)
    expect(discard).toHaveBeenCalledWith(created[1])
  })

  it('keeps three primed elements by default', () => {
    expect(PREVIEW_PRIME_MAX).toBe(3)
    const primer = createPreviewPrimer(build, discard)
    for (const id of [1, 2, 3, 4]) primer.prime(id)
    expect(discard).toHaveBeenCalledTimes(1)
    expect(discard).toHaveBeenCalledWith(created[0])
  })

  it('release frees the element of a track', () => {
    const primer = createPreviewPrimer(build, discard)
    primer.prime(1)
    primer.release(1)
    expect(discard).toHaveBeenCalledWith(created[0])
    expect(primer.take(1)).not.toBe(created[0])
  })
})

describe('observePreviewTarget', () => {
  type Callback = (entries: { isIntersecting: boolean }[]) => void
  let callback: Callback
  const disconnect = vi.fn()
  class FakeObserver {
    constructor(cb: Callback) {
      callback = cb
    }
    observe = vi.fn()
    disconnect = disconnect
  }
  const handlers = { onVisible: vi.fn(), onHidden: vi.fn() }
  const watch = (isSaveData = () => false) =>
    observePreviewTarget(document.body, handlers, {
      createObserver: FakeObserver as never,
      delayMs: 150,
      isSaveData,
    })

  beforeEach(() => {
    vi.useFakeTimers()
    vi.clearAllMocks()
  })
  afterEach(() => vi.useRealTimers())

  it('primes only after the card stayed in view', () => {
    watch()
    callback([{ isIntersecting: true }])
    vi.advanceTimersByTime(149)
    expect(handlers.onVisible).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(handlers.onVisible).toHaveBeenCalledTimes(1)
  })

  it('skips a card that scrolls past', () => {
    watch()
    callback([{ isIntersecting: true }])
    callback([{ isIntersecting: false }])
    vi.advanceTimersByTime(500)
    expect(handlers.onVisible).not.toHaveBeenCalled()
    expect(handlers.onHidden).not.toHaveBeenCalled()
  })

  it('releases when a primed card leaves or is unmounted', () => {
    const stop = watch()
    callback([{ isIntersecting: true }])
    vi.advanceTimersByTime(150)
    callback([{ isIntersecting: false }])
    expect(handlers.onHidden).toHaveBeenCalledTimes(1)
    callback([{ isIntersecting: true }])
    vi.advanceTimersByTime(150)
    stop()
    expect(handlers.onHidden).toHaveBeenCalledTimes(2)
    expect(disconnect).toHaveBeenCalled()
  })

  it('does not buffer on a data-saver connection', () => {
    watch(() => true)
    callback([{ isIntersecting: true }])
    vi.advanceTimersByTime(500)
    expect(handlers.onVisible).not.toHaveBeenCalled()
  })
})
