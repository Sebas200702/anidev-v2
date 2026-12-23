// @vitest-environment happy-dom
import { StageCards } from '@party/components/RoomStage/StageCards'
import { partySessionStore } from '@party/session/store'
import { act } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { createMember, render, setLiveRoom, textOf } from './room-test-support'

vi.mock('@player/components/MediaShell/browser', () => ({
  navigateTo: vi.fn(),
}))

describe('StageCards', () => {
  it('shows nothing when there is nothing about oneself to say', () => {
    setLiveRoom()
    expect(render(<StageCards />).innerHTML).toBe('')
  })

  it('tells a new host and puts the card away on "Got it"', () => {
    setLiveRoom({ isNewHost: true })
    const host = render(<StageCards />)
    expect(textOf(host)).toContain("You're the host now")
    act(() => host.querySelector('button')?.click())
    expect(partySessionStore.getState().isNewHost).toBe(false)
    expect(host.innerHTML).toBe('')
  })

  it('says what is not allowed and who may do it', () => {
    setLiveRoom({
      denied: 'order',
      members: [
        createMember('ari', { role: 'host', name: 'Ari' }),
        createMember('me', { name: 'Me' }),
        createMember('dj', { role: 'dj', name: 'Dee' }),
      ],
    })
    const host = render(<StageCards />)
    expect(textOf(host)).toContain('Change the order')
    expect(textOf(host)).toContain('Ari and Dee can do this here.')
    act(() => host.querySelector('button')?.click())
    expect(partySessionStore.getState().denied).toBeNull()
  })

  it('shows the last thing asked while waiting for an answer', () => {
    setLiveRoom({
      asked: [
        { id: '1', type: 'skip', what: 'skip ahead', permissions: ['skip'] },
        {
          id: '2',
          type: 'setCurrent',
          what: 'play this',
          permissions: ['play'],
        },
      ] as never,
    })
    const host = render(<StageCards />)
    expect(textOf(host)).toContain('You asked to play this')
    expect(textOf(host)).toContain('Waiting for an answer')
    expect(host.querySelector('button')).toBeNull()
  })

  it('puts being the new host before a denied action', () => {
    setLiveRoom({ isNewHost: true, denied: 'add' })
    expect(textOf(render(<StageCards />))).toContain("You're the host now")
  })
})
