import { beforeEach, describe, expect, it, vi } from 'vitest'
import { dispatch, resetTransport, setTransport } from '@player/commands'
import { createInitialState } from '@player/stores/use-player-store/initial'
import { playerStore } from '@player/stores/use-player-store/store'
import type { PlayerCommand } from '@player/types'
import { makeItem } from '@player/__tests__/helpers/queue'

const send = vi.fn()
const sent = () =>
  send.mock.calls.at(-1)?.[0] as PlayerCommand & {
    allowRepeats?: boolean
  }
const allow = (isAllowed: boolean) =>
  playerStore.setState((state) => ({
    prefs: {
      ...state.prefs,
      queue: { ...state.prefs.queue, allowRepeats: isAllowed },
    },
  }))
const auto = (uid: string) => ({ ...makeItem(uid), origin: 'auto' as const })

describe('dispatch with repeats allowed', () => {
  beforeEach(() => {
    send.mockClear()
    playerStore.setState(createInitialState(), true)
    setTransport({ send, onRemote: () => () => {} })
  })

  it('leaves the command alone when repeats are off', () => {
    allow(false)
    dispatch({ type: 'enqueue', item: makeItem('a') })
    expect(sent().allowRepeats).toBeUndefined()
  })

  it.each(['enqueue', 'playNext'] as const)(
    'lets what the viewer chose with %s repeat',
    (type) => {
      allow(true)
      dispatch({ type, item: makeItem('a') })
      expect(sent().allowRepeats).toBe(true)
    }
  )

  it.each(['enqueue', 'playNext'] as const)(
    'never repeats what the player adds with %s',
    (type) => {
      allow(true)
      dispatch({ type, item: auto('a') })
      expect(sent().allowRepeats).toBeUndefined()
    }
  )

  it('lets a batch the viewer chose repeat', () => {
    allow(true)
    dispatch({ type: 'enqueueMany', items: [makeItem('a'), makeItem('b')] })
    expect(sent().allowRepeats).toBe(true)
  })

  it('never repeats a batch with an automatic item', () => {
    allow(true)
    dispatch({ type: 'enqueueMany', items: [makeItem('a'), auto('b')] })
    expect(sent().allowRepeats).toBeUndefined()
  })

  it('does not touch other commands', () => {
    allow(true)
    dispatch({ type: 'playNow', item: makeItem('a') })
    expect(sent().allowRepeats).toBeUndefined()
    resetTransport()
  })
})
