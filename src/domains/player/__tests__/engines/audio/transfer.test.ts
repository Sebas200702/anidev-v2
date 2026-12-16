/**
 * Audio to video hand-over of the music engine.
 *
 * @module domains/player/__tests__/engines/audio/transfer
 */
import { transferPlayback } from '@player/engines/audio/transfer'
import { describe, expect, it, vi } from 'vitest'
import { FakeAudio } from '../../helpers/audio'

const graph = {
  connect: vi.fn(async () => {}),
  setChannel: vi.fn(),
  rampChannel: vi.fn(),
}

const setup = () => {
  const from = new FakeAudio()
  const to = new FakeAudio()
  from.paused = false
  from.currentTime = 63.6
  return { from, to }
}

describe('transferPlayback', () => {
  it('seeks the new element once its metadata arrives, before canplay', async () => {
    const { from, to } = setup()
    const swapped = vi.fn()
    const done = transferPlayback({
      from: from as never,
      to: to as never,
      url: '/media/music/1/video',
      graph: graph as never,
      rate: 1,
      signal: new AbortController().signal,
      onSwap: swapped,
    })
    expect(to.currentTime).toBe(0)
    to.emit('loadedmetadata')
    expect(to.currentTime).toBe(63.6)
    to.emit('canplay')
    await done
    expect(swapped).toHaveBeenCalledTimes(1)
    expect(to.play).toHaveBeenCalled()
  })

  it('catches up with the old element, which kept playing while it loaded', async () => {
    const { from, to } = setup()
    const done = transferPlayback({
      from: from as never,
      to: to as never,
      url: '/media/music/1/video',
      graph: graph as never,
      rate: 1,
      signal: new AbortController().signal,
      onSwap: vi.fn(),
    })
    to.emit('loadedmetadata')
    from.currentTime = 66.1
    to.emit('canplay')
    await done
    expect(to.currentTime).toBe(66.1)
  })

  it('does not seek again when the positions already match', async () => {
    const { from, to } = setup()
    const done = transferPlayback({
      from: from as never,
      to: to as never,
      url: '/media/music/1/video',
      graph: graph as never,
      rate: 1,
      signal: new AbortController().signal,
      onSwap: vi.fn(),
    })
    to.emit('loadedmetadata')
    from.currentTime = 63.7
    to.emit('canplay')
    await done
    expect(to.currentTime).toBe(63.6)
  })

  it('lines up again after play() when the video buffered for a while', async () => {
    const { from, to } = setup()
    to.play.mockImplementationOnce(async () => {
      from.currentTime = 70
      to.paused = false
    })
    const done = transferPlayback({
      from: from as never,
      to: to as never,
      url: '/media/music/1/video',
      graph: graph as never,
      rate: 1,
      signal: new AbortController().signal,
      onSwap: vi.fn(),
    })
    to.emit('loadedmetadata')
    to.emit('canplay')
    await done
    expect(to.currentTime).toBe(70)
  })
})
