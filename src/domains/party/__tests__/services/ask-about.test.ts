import { aboutCommand } from '@party/services/ask/about'
import type { PartyCommand } from '@party/schemas'
import type { QueueState } from '@party/utils/apply-queue'
import { describe, expect, it } from 'vitest'

const song = (title: string, subtitle = 'milet') => ({
  kind: 'music',
  title,
  subtitle,
  payload: {},
})

const queue = {
  items: { u1: song('Anytime Anywhere') },
  order: ['u1'],
} as unknown as QueueState

const cmd = (value: unknown) => value as PartyCommand

describe('aboutCommand', () => {
  it('names what an enqueue adds, a play-now one as setCurrent', () => {
    const items = [song('Anytime Anywhere'), song('Prover', 'milet')]
    expect(
      aboutCommand(
        cmd({ type: 'enqueue', payload: { items, position: 'end' } }),
        queue
      )
    ).toEqual({ type: 'enqueue', title: '2 songs by milet' })
    expect(
      aboutCommand(
        cmd({ type: 'enqueue', payload: { items, position: 'now' } }),
        queue
      )
    ).toEqual({ type: 'setCurrent', title: 'Anytime Anywhere by milet' })
  })

  it('looks up the target item of setCurrent, remove and move', () => {
    for (const type of ['setCurrent', 'remove', 'move'])
      expect(
        aboutCommand(cmd({ type, payload: { uid: 'u1' } }), queue)
      ).toEqual({ type, title: 'Anytime Anywhere by milet' })
    expect(
      aboutCommand(cmd({ type: 'remove', payload: { uid: 'zz' } }), queue)
    ).toEqual({ type: 'remove', title: undefined })
    expect(aboutCommand(cmd({ type: 'remove', payload: {} }), queue)).toEqual({
      type: 'remove',
      title: undefined,
    })
  })

  it('carries the value of seek and rate, and only the type otherwise', () => {
    expect(
      aboutCommand(cmd({ type: 'seek', payload: { position: 42 } }), queue)
    ).toEqual({ type: 'seek', position: 42 })
    expect(
      aboutCommand(cmd({ type: 'rate', payload: { rate: 1.5 } }), queue)
    ).toEqual({ type: 'rate', rate: 1.5 })
    expect(aboutCommand(cmd({ type: 'next' }), queue)).toEqual({ type: 'next' })
  })
})
