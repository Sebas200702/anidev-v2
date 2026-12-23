// @vitest-environment happy-dom
import { RoomPanel } from '@party/components/RoomPanel/RoomPanel'
import { act } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createMember, render, setLiveRoom, setRoom } from './room-test-support'

const phone = vi.hoisted(() => ({ value: false }))

vi.mock('@player/components/MediaShell/browser', () => ({
  navigateTo: vi.fn(),
}))
vi.mock('@hooks/use-media-query', () => ({
  useMediaQuery: () => phone.value,
}))
vi.mock('@party/components/RoomQueue', () => ({
  RoomQueue: () => <div data-view="queue" />,
}))
vi.mock('@party/components/ChatTab', () => ({
  ChatTab: () => <div data-view="chat" />,
}))
vi.mock('@party/components/PeopleTab', () => ({
  PeopleTab: ({ onOpen }: { onOpen: (id: string) => void }) => (
    <button type="button" data-view="people" onClick={() => onOpen('noa')} />
  ),
  PersonView: ({ userId, onBack }: { userId: string; onBack: () => void }) => (
    <button
      type="button"
      data-view="person"
      data-user={userId}
      onClick={onBack}
    />
  ),
}))

const views = (host: HTMLElement) =>
  [...host.querySelectorAll('[data-view]')].map((el) =>
    el.getAttribute('data-view')
  )
const tab = (host: HTMLElement, name: string) =>
  [...host.querySelectorAll<HTMLButtonElement>('[role=tab]')].find((t) =>
    t.textContent?.startsWith(name)
  ) as HTMLButtonElement

beforeEach(() => {
  phone.value = false
})

describe('RoomPanel', () => {
  it('starts on the queue and counts what is queued, who is here and unread', () => {
    setLiveRoom({ unread: 4 })
    const host = render(<RoomPanel />)
    expect(views(host)).toEqual(['queue'])
    expect(tab(host, 'Queue').textContent).toBe('Queue2')
    expect(tab(host, 'People').textContent).toBe('People3')
    expect(tab(host, 'Chat').textContent).toContain('4')
  })

  it('shows nothing inside before anyone is in the room', () => {
    setRoom()
    expect(views(render(<RoomPanel />))).toEqual([])
  })

  it('switches between the queue, the people and the chat', () => {
    setLiveRoom()
    const host = render(<RoomPanel />)
    act(() => tab(host, 'People').click())
    expect(views(host)).toEqual(['people'])
    act(() => tab(host, 'Chat').click())
    expect(views(host)).toEqual(['chat'])
    const panel = host.querySelector('[role=tabpanel]')
    expect(panel?.getAttribute('aria-labelledby')).toBe(tab(host, 'Chat').id)
    act(() => tab(host, 'Queue').click())
    expect(views(host)).toEqual(['queue'])
  })

  it('opens a person in place of the panel and goes back', () => {
    setLiveRoom()
    const host = render(<RoomPanel />)
    act(() => tab(host, 'People').click())
    act(() => host.querySelector<HTMLElement>('[data-view=people]')?.click())
    expect(views(host)).toEqual(['person'])
    expect(host.querySelector('[data-user]')?.getAttribute('data-user')).toBe(
      'noa'
    )
    act(() => host.querySelector<HTMLElement>('[data-view=person]')?.click())
    expect(views(host)).toEqual(['people'])
  })

  it('keeps the tabs under a person on a phone', () => {
    phone.value = true
    setLiveRoom()
    const host = render(<RoomPanel />)
    act(() => tab(host, 'People').click())
    act(() => host.querySelector<HTMLElement>('[data-view=people]')?.click())
    expect(views(host)).toContain('person')
    expect(host.querySelector('[role=tablist]')).not.toBeNull()
  })

  it('drops the person when they leave or take over', () => {
    setLiveRoom()
    const host = render(<RoomPanel />)
    act(() => tab(host, 'People').click())
    act(() => host.querySelector<HTMLElement>('[data-view=people]')?.click())
    expect(views(host)).toEqual(['person'])
    setLiveRoom({
      members: [createMember('ari', { role: 'host' }), createMember('me')],
    })
    expect(views(host)).toEqual(['people'])
  })
})
