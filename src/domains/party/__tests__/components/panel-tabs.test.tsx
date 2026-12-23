// @vitest-environment happy-dom
import { PanelTabs } from '@party/components/RoomPanel/PanelTabs'
import { act } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { render } from './room-test-support'

const tabs = (host: HTMLElement) => [
  ...host.querySelectorAll<HTMLButtonElement>('[role=tab]'),
]

describe('PanelTabs', () => {
  it('marks the current tab and gives only it a tab stop', () => {
    const host = render(
      <PanelTabs current="people" counts={{}} onChange={vi.fn()} id="p" />
    )
    expect(tabs(host).map((t) => t.getAttribute('aria-selected'))).toEqual([
      'false',
      'true',
      'false',
    ])
    expect(tabs(host).map((t) => t.tabIndex)).toEqual([-1, 0, -1])
    expect(tabs(host)[1].id).toBe('p-people')
    expect(tabs(host)[1].getAttribute('aria-controls')).toBe('p-panel')
  })

  it('shows counts, and tells screen readers the chat ones are unread', () => {
    const host = render(
      <PanelTabs
        current="queue"
        counts={{ queue: 3, chat: 2, people: 0 }}
        onChange={vi.fn()}
        id="p"
      />
    )
    const [queue, people, chat] = tabs(host)
    expect(queue.textContent).toBe('Queue3')
    expect(people.textContent).toBe('People')
    expect(chat.textContent).toBe('Chat2 unread')
  })

  it('reports the tab that is clicked', () => {
    const onChange = vi.fn()
    const host = render(
      <PanelTabs current="queue" counts={{}} onChange={onChange} id="p" />
    )
    act(() => tabs(host)[2].click())
    expect(onChange).toHaveBeenCalledWith('chat')
  })

  it.each([
    ['ArrowRight', 'queue', 'people', 1],
    ['ArrowLeft', 'queue', 'chat', 2],
    ['ArrowRight', 'chat', 'queue', 0],
  ])('%s from %s moves to %s and focuses it', (key, current, next, index) => {
    const onChange = vi.fn()
    const host = render(
      <PanelTabs
        current={current as 'queue'}
        counts={{}}
        onChange={onChange}
        id="p"
      />
    )
    const from = tabs(host).find(
      (t) => t.getAttribute('aria-selected') === 'true'
    )
    const event = new KeyboardEvent('keydown', {
      key,
      bubbles: true,
      cancelable: true,
    })
    act(() => {
      from?.dispatchEvent(event)
    })
    expect(event.defaultPrevented).toBe(true)
    expect(onChange).toHaveBeenCalledWith(next)
    expect(document.activeElement).toBe(tabs(host)[index])
  })

  it('ignores other keys', () => {
    const onChange = vi.fn()
    const host = render(
      <PanelTabs current="queue" counts={{}} onChange={onChange} id="p" />
    )
    const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })
    act(() => {
      tabs(host)[0].dispatchEvent(event)
    })
    expect(onChange).not.toHaveBeenCalled()
  })
})
