// @vitest-environment happy-dom
import { RoomQueue } from '@party/components/RoomQueue/RoomQueue'
import { act } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { asHost, button, queue } from './room-queue-support'
import { createMember, render, setLiveRoom, textOf } from './room-test-support'

const act_ = vi.hoisted(() => vi.fn())
const takeOut = vi.hoisted(() => vi.fn())

vi.mock('@player/components/MediaShell/browser', () => ({
  navigateTo: vi.fn(),
}))
vi.mock('@party/session/request', async (orig) => ({
  ...(await orig<object>()),
  act: act_,
}))
vi.mock('@party/session/actions', async (orig) => ({
  ...(await orig<object>()),
  takeOut,
}))
vi.mock('@party/components/RulesButton', () => ({
  RulesButton: ({ children }: { children: string }) => (
    <button type="button" data-rules>
      {children}
    </button>
  ),
}))

beforeEach(() => {
  act_.mockReset()
  takeOut.mockReset()
})

describe('RoomQueue', () => {
  it('splits what plays, what comes next and what was played', () => {
    setLiveRoom({ ...queue, members: asHost })
    const text = textOf(render(<RoomQueue />))
    expect(text).toContain('Now playing')
    expect(text).toContain('Up next · 2')
    expect(text).toContain('Played · 1')
    expect(text).toContain('Add to queue')
  })

  it('picks a row to play when it is pressed', () => {
    setLiveRoom({ ...queue, members: asHost })
    const host = render(<RoomQueue />)
    act(() => button(host, 'Play Title c')?.click())
    expect(act_).toHaveBeenCalledWith('pick', {
      type: 'setCurrent',
      payload: { uid: 'c' },
    })
  })

  it('shows the host the rules and who may add', () => {
    setLiveRoom({ ...queue, members: asHost })
    const host = render(<RoomQueue />)
    expect(host.querySelector('[data-rules]')?.textContent).toBe(
      'Change permissions'
    )
  })

  it('lets a listener take out only what they added, and not reorder', () => {
    setLiveRoom({
      ...queue,
      order: ['a', 'c', 'b', 'd'],
      playback: { ...queue.playback, uid: 'a' },
    })
    const host = render(<RoomQueue />)
    expect(button(host, 'Remove Title b from queue')).not.toBeNull()
    expect(button(host, 'Remove Title c from queue')).toBeNull()
    expect(host.querySelector('[data-queue-grip]')).toBeNull()
    expect(host.querySelector('[data-rules]')).toBeNull()
    expect(textOf(host)).not.toContain('Clear')
  })

  it('explains to a listener what they can do', () => {
    setLiveRoom({ ...queue })
    const host = render(<RoomQueue />)
    expect(host.querySelectorAll('li').length).toBeGreaterThan(3)
    expect(textOf(host)).toMatch(/ask|can/i)
  })

  it('offers no add button to someone who may not add', () => {
    setLiveRoom({
      ...queue,
      members: [createMember('me', { overrides: { add: 'block' } })],
    })
    expect(textOf(render(<RoomQueue />))).not.toContain('Add to queue')
  })

  it('says what to do with an empty queue', () => {
    setLiveRoom({ items: {}, order: [], playback: null, members: asHost })
    expect(textOf(render(<RoomQueue />))).toContain(
      'Nothing after this. Add something for everyone.'
    )
  })

  it('tells a follower, in tone order, who has the controls', () => {
    const levels = Object.fromEntries(
      ['add', 'order', 'remove', 'play', 'skip', 'pick', 'seek', 'rate'].map(
        (name) => [name, name === 'add' ? 'ask' : 'block']
      )
    )
    setLiveRoom({
      ...queue,
      rolePermissions: { dj: levels, listener: levels } as never,
      members: [
        createMember('ari', { role: 'host', name: 'Ari', tone: 2 }),
        createMember('dee', { role: 'dj', name: 'Dee', tone: 1 }),
        createMember('me'),
      ],
    })
    const text = textOf(render(<RoomQueue />))
    expect(text).toContain('Dee and Ari have the controls.')
    expect(text).toContain('You can ask to add to the queue.')
  })
})
