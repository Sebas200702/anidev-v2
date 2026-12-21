import { beforeEach, describe, expect, it, vi } from 'vitest'
import { dispatch, resetTransport, setTransport } from '@player/commands'
import { createInitialState } from '@player/stores/use-player-store/initial'
import { playerStore } from '@player/stores/use-player-store/store'
import type { PlayerCommand } from '@player/types'
import { getCurrentUid } from '@player/services/queue'
import { command, makeItem } from '@player/__tests__/helpers/queue'

describe('dispatch', () => {
  beforeEach(() => {
    resetTransport()
    playerStore.setState(createInitialState(), true)
  })

  it('applies a command to the store through the local transport', () => {
    dispatch({ type: 'playNow', item: makeItem('a') })
    const { queue, playback } = playerStore.getState()
    expect(getCurrentUid(queue)).toBe('a')
    expect(queue.revision).toBe(1)
    expect(playback).toMatchObject({ uid: 'a', status: 'loading' })
  })

  it('stamps an envelope with the revision the issuer saw', () => {
    dispatch({ type: 'enqueue', item: makeItem('a') })
    const sent = dispatch({ type: 'enqueue', item: makeItem('b') })
    expect(sent).toMatchObject({ actorId: 'local', baseRevision: 1 })
    expect(sent.id).toBeTruthy()
    expect(sent.issuedAt).toBeGreaterThan(0)
  })

  it('fills in a seed for setShuffle when none is given', () => {
    const sent = dispatch({ type: 'setShuffle', enabled: true })
    expect(sent.type === 'setShuffle' && typeof sent.seed).toBe('number')
  })

  it('routes commands through a replaced transport and applies remote ones', () => {
    const send = vi.fn()
    let remote: (command: PlayerCommand) => void = () => {}
    setTransport({
      send,
      onRemote: (callback) => {
        remote = callback
        return () => {}
      },
    })
    dispatch({ type: 'clear' })
    expect(send).toHaveBeenCalledOnce()
    expect(playerStore.getState().queue.revision).toBe(0)
    remote(command({ type: 'enqueue', item: makeItem('r') }))
    expect(getCurrentUid(playerStore.getState().queue)).toBe('r')
  })
})
