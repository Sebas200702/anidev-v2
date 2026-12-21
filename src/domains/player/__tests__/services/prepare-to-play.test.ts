/**
 * @module domains/player/__tests__/services/prepare-to-play
 */
import { prepareToPlay } from '@player/commands/prepare-to-play'
import { DEFAULT_PREFS } from '@player/constants'
import { playerStore } from '@player/stores/use-player-store/store'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { makeItem, queueOf } from '@player/__tests__/helpers/queue'

const setup = (onPlay: 'keep' | 'replace' | 'ask', queue = queueOf('a', 'b')) =>
  playerStore.setState({
    queue,
    prefs: { ...DEFAULT_PREFS, queue: { ...DEFAULT_PREFS.queue, onPlay } },
  })
const orderNow = () => playerStore.getState().queue.order

describe('playing something else', () => {
  beforeEach(() => setup('keep'))
  afterEach(() => playerStore.setState({ queue: queueOf() }))

  it('keeps the queue and plays', async () => {
    const play = vi.fn()
    await prepareToPlay(makeItem('x'), play)
    expect(orderNow()).toEqual(['a', 'b'])
    expect(play).toHaveBeenCalledTimes(1)
  })

  it('replaces the queue and plays', async () => {
    setup('replace')
    const play = vi.fn()
    await prepareToPlay(makeItem('x'), play)
    expect(orderNow()).toEqual([])
    expect(play).toHaveBeenCalledTimes(1)
  })

  it('leaves the queue alone when what plays is already in it', async () => {
    setup('replace')
    await prepareToPlay(makeItem('b'), vi.fn())
    expect(orderNow()).toEqual(['a', 'b'])
  })

  it('asks in the app, and replaces only when the viewer says so', async () => {
    setup('ask')
    const keep = vi.fn(async () => 'keep')
    const play = vi.fn()
    await prepareToPlay(makeItem('x'), play, keep)
    expect(keep).toHaveBeenCalledTimes(1)
    expect(orderNow()).toEqual(['a', 'b'])
    expect(play).toHaveBeenCalledTimes(1)
    await prepareToPlay(makeItem('x'), play, async () => 'replace')
    expect(orderNow()).toEqual([])
    expect(play).toHaveBeenCalledTimes(2)
  })

  it('plays nothing when the viewer dismisses the question', async () => {
    setup('ask')
    const play = vi.fn()
    await prepareToPlay(makeItem('x'), play, async () => null)
    expect(orderNow()).toEqual(['a', 'b'])
    expect(play).not.toHaveBeenCalled()
  })

  it('has nothing to ask when the queue is empty', async () => {
    setup('ask', queueOf())
    const ask = vi.fn(async () => 'replace')
    const play = vi.fn()
    await prepareToPlay(makeItem('x'), play, ask)
    expect(ask).not.toHaveBeenCalled()
    expect(play).toHaveBeenCalledTimes(1)
  })
})
