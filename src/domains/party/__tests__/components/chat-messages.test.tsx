// @vitest-environment happy-dom
import { ChatMessages } from '@party/components/ChatTab/ChatMessages'
import { act } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { makeMember, mount, rerender, unmountAll } from './ui-support'

vi.mock('@config/env')
vi.mock('@party/utils/format-hour', () => ({ formatHour: () => '10:00' }))

afterEach(unmountAll)

const said = (id: string, userId: string, name: string, sentAt: number) =>
  ({ id, userId, name, text: `msg ${id}`, sentAt, avatar: null }) as never

describe('ChatMessages', () => {
  it('invites to say something when it is empty', async () => {
    const host = await mount(
      <ChatMessages messages={[]} moments={[]} members={[]} />
    )
    expect(host.textContent).toBe('Nobody has said anything yet.')
  })

  it('shows messages and moments in time order, "You" for mine', async () => {
    const host = await mount(
      <ChatMessages
        messages={[said('a', 'me', 'Me', 1), said('b', 'u1', 'Mika', 3)]}
        moments={[{ id: 'm', text: 'Mika added Song', sentAt: 2 }]}
        members={[makeMember({ tone: 3 })]}
        userId="me"
      />
    )
    const items = [...host.querySelectorAll('li')].map((li) => li.textContent)
    expect(items[0]).toContain('You')
    expect(items[0]).toContain('msg a')
    expect(items[1]).toBe('Mika added Song')
    expect(items[2]).toContain('Mika')
    expect(host.querySelector('ol')?.getAttribute('aria-label')).toBe(
      'Messages'
    )
  })

  const geometry = (list: Element, height: number) => {
    Object.defineProperty(list, 'scrollHeight', {
      value: height,
      configurable: true,
    })
    Object.defineProperty(list, 'scrollTop', {
      value: 0,
      writable: true,
      configurable: true,
    })
    Object.defineProperty(list, 'clientHeight', {
      value: 100,
      configurable: true,
    })
  }

  const render = (messages: unknown[]) => (
    <ChatMessages messages={messages as never} moments={[]} members={[]} />
  )

  it('follows new messages while at the bottom', async () => {
    const host = await mount(render([said('a', 'u1', 'Mika', 1)]))
    const list = host.querySelector('ol') as HTMLOListElement
    geometry(list, 500)
    list.scrollTop = 410
    await act(async () => list.dispatchEvent(new Event('scroll')))
    await rerender(
      render([said('a', 'u1', 'Mika', 1), said('b', 'u1', 'Mika', 2)])
    )
    expect(list.scrollTop).toBe(500)
  })

  it('leaves the person reading back where they are', async () => {
    const host = await mount(render([said('a', 'u1', 'Mika', 1)]))
    const list = host.querySelector('ol') as HTMLOListElement
    geometry(list, 500)
    list.scrollTop = 100
    await act(async () => list.dispatchEvent(new Event('scroll')))
    await rerender(
      render([said('a', 'u1', 'Mika', 1), said('b', 'u1', 'Mika', 2)])
    )
    expect(list.scrollTop).toBe(100)
  })
})
