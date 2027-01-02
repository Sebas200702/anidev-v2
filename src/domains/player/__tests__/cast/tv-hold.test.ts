import { describe, expect, it, vi } from 'vitest'

import { createHold } from '@player/components/cast-tv/hold'

const playerIn = (state: string) => ({
  play: vi.fn(),
  pause: vi.fn(),
  getPlayerState: () => state,
})

describe('TV hold during a switch', () => {
  it('pauses, then plays again when nothing new was loaded', () => {
    const player = playerIn('PLAYING')
    const hold = createHold(player)

    hold.set(true)
    expect(hold.isHeld).toBe(true)
    expect(player.pause).toHaveBeenCalledOnce()
    hold.set(false)

    expect(hold.isHeld).toBe(false)
    expect(player.play).toHaveBeenCalledOnce()
  })

  it('leaves playback to the new media once it loads', () => {
    const player = playerIn('PLAYING')
    const hold = createHold(player)

    hold.set(true)
    hold.loaded()
    hold.set(false)

    expect(hold.isHeld).toBe(false)
    expect(player.play).not.toHaveBeenCalled()
  })
})
