import { describe, expect, it } from 'vitest'
import type { PartyPlaybackState } from '@party/schemas'
import type { QueueState } from '@party/utils/apply-queue'
import { planCommand } from '@party/utils/plan-command'

const NOW = 9_000_000
const queueOf = (...uids: string[]): QueueState => ({
  items: Object.fromEntries(
    uids.map((uid) => [
      uid,
      {
        uid,
        kind: 'music',
        resourceId: `music:${uid}`,
        title: uid,
        payload: {},
      },
    ])
  ) as QueueState['items'],
  order: uids,
})
const playing = (uid: string | null): PartyPlaybackState => ({
  uid,
  status: 'playing',
  positionAt: { position: 30, wallClock: NOW - 1000 },
  rate: 1,
})
const plan = (
  queue: QueueState,
  playback: PartyPlaybackState | undefined,
  type: string,
  payload?: unknown
) =>
  planCommand({ queue, playback, nowMs: NOW }, {
    id: 'c',
    baseRevision: 0,
    type,
    payload,
  } as never)

describe('planCommand', () => {
  it('plays/pauses without touching the queue', () => {
    const result = plan(queueOf('a'), playing('a'), 'pause')
    expect(result.queue).toBeUndefined()
    expect(result.playback?.status).toBe('paused')
  })

  it('setCurrent only accepts an item that is in the queue, or null', () => {
    expect(
      plan(queueOf('a'), undefined, 'setCurrent', { uid: 'a' }).playback?.uid
    ).toBe('a')
    expect(
      plan(queueOf('a'), undefined, 'setCurrent', { uid: null }).playback?.uid
    ).toBeNull()
    expect(() =>
      plan(queueOf('a'), undefined, 'setCurrent', { uid: 'zzz' })
    ).toThrowError(expect.objectContaining({ code: 'PARTY_QUEUE_INVALID' }))
  })

  it('enqueue changes the queue only; the current item keeps playing', () => {
    const result = plan(queueOf('a'), playing('a'), 'enqueue', {
      items: [
        {
          uid: 'b',
          kind: 'music',
          resourceId: 'music:b',
          title: 'b',
          payload: {},
        },
      ],
    })
    expect(result.queue?.order).toEqual(['a', 'b'])
    expect(result.playback).toBeUndefined()
  })

  it('next switches item, rewinds, and starts once it has loaded', () => {
    const result = plan(queueOf('a', 'b'), playing('a'), 'next')
    expect(result.queue).toBeUndefined()
    expect(result.playback).toEqual({
      uid: 'b',
      status: 'loading',
      positionAt: { position: 0, wallClock: NOW },
      rate: 1,
    })
  })

  it('waits for everything that comes on, except a chapter', () => {
    const queue = queueOf('a', 'b')
    const on = { ...playing('a'), status: 'loading' }
    expect(
      plan(queue, playing('a'), 'setCurrent', { uid: 'b' }).playback?.status
    ).toBe('loading')
    expect(plan(queue, on, 'next').playback?.status).toBe('loading')
    queue.items.b.kind = 'manga'
    expect(plan(queue, on, 'next').playback?.status).toBe('playing')
  })

  it('play starts a waiting room at once', () => {
    const on = { ...playing('a'), status: 'loading' }
    expect(plan(queueOf('a'), on, 'play').playback).toMatchObject({
      status: 'playing',
      positionAt: { position: 30, wallClock: NOW },
    })
  })

  it('next from a paused room stays paused', () => {
    const paused = { ...playing('a'), status: 'paused' }
    expect(plan(queueOf('a', 'b'), paused, 'next').playback?.status).toBe(
      'paused'
    )
  })

  it('next past the end empties the player', () => {
    const result = plan(queueOf('a'), playing('a'), 'next')
    expect(result.playback?.uid).toBeNull()
    expect(result.playback?.status).toBe('idle')
  })

  it('previous on the first item restarts it', () => {
    const result = plan(queueOf('a', 'b'), playing('a'), 'previous')
    expect(result.playback?.uid).toBe('a')
    expect(result.playback?.positionAt.position).toBe(0)
  })

  it('removing the current item moves playback on; removing another leaves it', () => {
    const current = plan(queueOf('a', 'b'), playing('a'), 'remove', {
      uid: 'a',
    })
    expect(current.queue?.order).toEqual(['b'])
    expect(current.playback?.uid).toBe('b')

    const other = plan(queueOf('a', 'b'), playing('a'), 'remove', { uid: 'b' })
    expect(other.playback).toBeUndefined()
  })

  it('clear keeps what is playing, untouched', () => {
    const result = plan(queueOf('a', 'b'), playing('a'), 'clear')
    expect(result.queue).toEqual(queueOf('a'))
    expect(result.playback).toBeUndefined()
  })

  it('the first thing queued in an idle room starts playing', () => {
    const { items } = queueOf('b')
    const result = plan(queueOf(), undefined, 'enqueue', { items: [items.b] })
    expect(result.playback).toMatchObject({ uid: 'b', status: 'loading' })
  })

  it('moves on once when two people report the same ending', () => {
    const ended = { endedUid: 'a' }
    const result = plan(queueOf('a', 'b'), playing('a'), 'next', ended)
    expect(result.playback?.uid).toBe('b')
    expect(() =>
      plan(queueOf('a', 'b'), playing('b'), 'next', ended)
    ).toThrowError(expect.objectContaining({ code: 'PARTY_QUEUE_INVALID' }))
  })

  it('an invalid command plans nothing and throws', () => {
    expect(() =>
      plan(queueOf('a'), playing('a'), 'remove', { uid: 'nope' })
    ).toThrow()
  })
})

describe("planCommand, position 'now'", () => {
  const added = {
    items: [
      {
        uid: 'n',
        kind: 'music',
        resourceId: 'music:n',
        title: 'n',
        payload: {},
      },
    ],
    position: 'now',
  }

  it('puts it after the current item and starts it from the beginning', () => {
    const result = plan(queueOf('a', 'b'), playing('a'), 'enqueue', added)
    expect(result.queue?.order).toEqual(['a', 'n', 'b'])
    expect(result.playback).toMatchObject({
      uid: 'n',
      status: 'loading',
      positionAt: { position: 0 },
    })
  })

  it('plays even when the room was paused', () => {
    const paused = { ...playing('a'), status: 'paused' as const }
    const result = plan(queueOf('a'), paused, 'enqueue', added)
    expect(result.playback?.status).toBe('loading')
  })
})
