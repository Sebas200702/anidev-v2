import {
  createReporter,
  type TvReport,
} from '@player/components/cast-tv/report'
import type { CastReceiver } from '@player/components/cast-tv/sdk-types'
import { bindSession } from '@player/components/cast-tv/session'
import { beforeEach, describe, expect, it, vi } from 'vitest'

type Listener = (event?: Record<string, unknown>) => void

let store: Map<string, string>
let posted: TvReport[]
let now: number

const reporterOf = (session = 'a') =>
  createReporter({
    post: (report) => posted.push(report),
    storage: {
      getItem: (key) => store.get(key) ?? null,
      setItem: (key, value) => void store.set(key, value),
      removeItem: (key) => void store.delete(key),
    },
    now: () => now,
    session,
  })

const receiver = (senders: unknown[] = []) => {
  const on: Record<string, Listener> = {}
  const listen = (type: string, listener: Listener) =>
    void (on[type] = listener)
  let onLastLeft: (() => void) | undefined
  const stop = vi.fn()
  const context = {
    stop,
    getSenders: () => senders,
    getPlayerManager: () => ({ addEventListener: listen }),
    addEventListener: listen,
    setLastSenderDisconnectedHandler: (handler: () => void) => {
      onLastLeft = handler
    },
  }
  const framework = {
    CastReceiverContext: { getInstance: () => context },
    events: { EventType: { ERROR: 'error' } },
    system: {
      EventType: { SENDER_DISCONNECTED: 'left', SHUTDOWN: 'shutdown' },
    },
  } as unknown as CastReceiver['framework']
  const page = { addEventListener: listen } as Pick<Window, 'addEventListener'>
  return { framework, page, on, stop, lastLeft: () => onLastLeft?.() }
}

const kinds = () => posted.map(({ kind, reason }) => [kind, reason])

beforeEach(() => {
  store = new Map()
  posted = []
  now = 0
})

describe('the page that started the cast goes away', () => {
  it.each(['playing', 'paused', 'buffering', 'loading'])(
    'leaves the TV on while %s',
    (state) => {
      const tv = receiver()
      bindSession(tv.framework, reporterOf(), () => state, tv.page)
      tv.lastLeft()

      expect(tv.stop).not.toHaveBeenCalled()
    }
  )

  it.each(['idle', 'error'])('closes the TV while %s', (state) => {
    const tv = receiver()
    bindSession(tv.framework, reporterOf(), () => state, tv.page)
    tv.lastLeft()

    expect(tv.stop).toHaveBeenCalledOnce()
    expect(kinds()).toContainEqual(['closed', 'sender-left'])
  })

  it('is reported only when no other device is left', () => {
    const shared = receiver(['phone'])
    bindSession(shared.framework, reporterOf(), () => 'playing', shared.page)
    shared.on.left?.({ reason: 'requested_by_sender' })
    expect(kinds()).toEqual([['started', undefined]])

    const alone = receiver()
    bindSession(alone.framework, reporterOf(), () => 'playing', alone.page)
    alone.on.left?.({ reason: 'requested_by_sender' })
    expect(kinds().at(-1)).toEqual(['sender-left', 'requested_by_sender'])
  })
})

describe('reports of a TV session', () => {
  it('tells of a close once, with its first reason', () => {
    const tv = receiver()
    const stop = bindSession(
      tv.framework,
      reporterOf(),
      () => 'paused',
      tv.page
    )
    stop('viewer')
    tv.on.shutdown?.()
    tv.on.pagehide?.()

    expect(kinds()).toEqual([
      ['started', undefined],
      ['closed', 'viewer'],
    ])
  })

  it('carries the code of a player error', () => {
    const tv = receiver()
    bindSession(tv.framework, reporterOf(), () => 'error', tv.page)
    tv.on.error?.({ detailedErrorCode: 905 })

    expect(kinds().at(-1)).toEqual(['media-error', '905'])
  })

  it('says what it was doing and since when it did not play', () => {
    const reporter = reporterOf()
    reporter.alive({ state: 'playing', position: 60.4 })
    now = 300_000
    reporter.alive({ state: 'error', position: 60.4 })
    reporter.closed('system')

    expect(posted).toEqual([
      {
        session: 'a',
        kind: 'closed',
        uptime: 300,
        state: 'error',
        position: 60,
        sincePlaying: 300,
        reason: 'system',
      },
    ])
  })

  it('tells of a session the TV killed on the next start', () => {
    const killed = reporterOf('old')
    killed.started()
    now = 480_000
    killed.alive({ state: 'playing', position: 479 })
    posted = []
    reporterOf('new').started()

    expect(posted).toMatchObject([
      { session: 'old', kind: 'killed', uptime: 480, state: 'playing' },
      { session: 'new', kind: 'started' },
    ])
  })

  it('does not take a closed session for a killed one', () => {
    const closed = reporterOf('old')
    closed.alive({ state: 'playing', position: 1 })
    closed.closed('system')
    closed.alive({ state: 'idle', position: 0 })
    posted = []
    reporterOf('new').started()

    expect(kinds()).toEqual([['started', undefined]])
  })
})
