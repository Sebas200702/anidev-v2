import { createEndRelay } from '@player/cast/tv-link/end'
import type { CastChange, CastControl } from '@player/cast/types'
import { describe, expect, it, vi } from 'vitest'

const setup = (isPlaying = () => false) => {
  let change: (next: CastChange) => void = () => undefined
  const control = {
    getSnapshot: () => ({ isPlaying: isPlaying() }),
    subscribe: (listener: typeof change) => {
      change = listener
      return () => undefined
    },
  } as unknown as CastControl
  const relay = createEndRelay(control)
  const listener = vi.fn()
  relay.subscribe(listener)
  return { relay, listener, fromSdk: (next: CastChange) => change(next) }
}

describe('the end of the media on a TV', () => {
  it('is told once, whoever notices it', () => {
    const { relay, listener, fromSdk } = setup()
    relay.finish()
    fromSdk('ended')

    expect(listener.mock.calls).toEqual([['ended']])
  })

  it('is told again for the next load', () => {
    const { relay, listener } = setup()
    relay.finish()
    relay.reset()
    relay.finish()

    expect(listener).toHaveBeenCalledTimes(2)
  })

  it('moves nothing when the viewer chose to stay', () => {
    const { relay, listener, fromSdk } = setup()
    relay.hear('stay')
    fromSdk('ended')
    relay.finish()
    fromSdk('time')

    expect(listener.mock.calls).toEqual([['time']])
  })

  it('stays ended while the receiver settles, until it plays again', () => {
    let isPlaying = false
    const { relay, listener, fromSdk } = setup(() => isPlaying)
    relay.finish()
    fromSdk('status')
    fromSdk('time')
    isPlaying = true
    fromSdk('status')

    expect(listener.mock.calls).toEqual([['ended'], ['status']])
  })
})
