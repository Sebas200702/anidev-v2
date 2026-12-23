/**
 * @module domains/party/__tests__/session/commands.test
 */
import { sendCommand } from '@party/session/commands'
import { NO_SESSION, partySessionStore } from '@party/session/store'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createRoom } from './support'

const m = vi.hoisted(() => ({ callParty: vi.fn() }))
vi.mock('@party/session/api', () => ({ callParty: m.callParty }))

const reply = (change: Record<string, unknown> = {}) => ({
  isOk: true,
  status: 200,
  data: null,
  ...change,
})
const stale = (currentRevision: number) =>
  reply({
    isOk: false,
    status: 409,
    code: 'PARTY_STALE_REVISION',
    details: { currentRevision },
  })

beforeEach(() => {
  vi.useFakeTimers()
  vi.clearAllMocks()
  partySessionStore.setState(createRoom())
})

afterEach(() => {
  vi.useRealTimers()
  partySessionStore.setState({ ...NO_SESSION })
})

describe('sendCommand', () => {
  it('answers offline without a room', async () => {
    partySessionStore.setState({ code: null })
    await expect(sendCommand({ type: 'play' })).resolves.toEqual({
      isOk: false,
      status: 0,
      data: null,
    })
    expect(m.callParty).not.toHaveBeenCalled()
  })

  it('posts the command with an id and the current revision', async () => {
    m.callParty.mockResolvedValue(reply())
    await sendCommand({ type: 'pause' })
    const [method, path, body] = m.callParty.mock.calls[0]
    expect([method, path]).toEqual(['POST', '/ABCDEFGH/commands'])
    expect(body).toMatchObject({ type: 'pause', baseRevision: 5 })
    expect(body.id).toEqual(expect.any(String))
  })

  it('keeps commands in the order they were pressed', async () => {
    const order: string[] = []
    m.callParty.mockImplementation(async (_m, _p, body) => {
      order.push(`start ${body.type}`)
      await new Promise((r) => setTimeout(r, 10))
      order.push(`end ${body.type}`)
      return reply()
    })
    const first = sendCommand({ type: 'play' })
    const second = sendCommand({ type: 'pause' })
    await vi.advanceTimersByTimeAsync(30)
    await Promise.all([first, second])
    expect(order).toEqual([
      'start play',
      'end play',
      'start pause',
      'end pause',
    ])
  })

  it('waits 250 ms and resends with the same id when still in progress', async () => {
    m.callParty
      .mockResolvedValueOnce(
        reply({ isOk: false, status: 409, code: 'PARTY_COMMAND_IN_PROGRESS' })
      )
      .mockResolvedValueOnce(reply())
    const run = sendCommand({ type: 'play' })
    await vi.advanceTimersByTimeAsync(250)
    expect((await run).isOk).toBe(true)
    const [one, two] = m.callParty.mock.calls.map(([, , body]) => body)
    expect(two.id).toBe(one.id)
  })

  it('resends on the revision the server named once the stream delivers it', async () => {
    m.callParty.mockResolvedValueOnce(stale(8)).mockResolvedValueOnce(reply())
    const run = sendCommand({ type: 'play' })
    await vi.advanceTimersByTimeAsync(0)
    partySessionStore.setState({ revision: 8 })
    await vi.advanceTimersByTimeAsync(0)
    expect((await run).isOk).toBe(true)
    expect(m.callParty.mock.calls[1][2].baseRevision).toBe(8)
  })

  it('gives up waiting for the stream after 1.5 s and resends anyway', async () => {
    m.callParty.mockResolvedValueOnce(stale(9)).mockResolvedValueOnce(reply())
    const run = sendCommand({ type: 'play' })
    await vi.advanceTimersByTimeAsync(1500)
    await run
    expect(m.callParty).toHaveBeenCalledTimes(2)
    expect(m.callParty.mock.calls[1][2].baseRevision).toBe(9)
  })

  it('resends at once when the revision already arrived', async () => {
    partySessionStore.setState({ revision: 20 })
    m.callParty.mockResolvedValueOnce(stale(7)).mockResolvedValueOnce(reply())
    await sendCommand({ type: 'play' })
    expect(m.callParty).toHaveBeenCalledTimes(2)
  })

  it('drops a skip when somebody else already moved the queue', async () => {
    m.callParty.mockResolvedValueOnce(stale(6))
    const run = sendCommand({ type: 'next' })
    await vi.advanceTimersByTimeAsync(0)
    partySessionStore.setState({
      revision: 6,
      playback: { ...(createRoom().playback as object), uid: 'b' },
    })
    expect((await run).code).toBe('PARTY_STALE_REVISION')
    expect(m.callParty).toHaveBeenCalledTimes(1)
  })
})
