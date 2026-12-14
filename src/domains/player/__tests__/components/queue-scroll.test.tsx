// @vitest-environment happy-dom
/**
 * The queue list scrolls inside its own container; header and footer stay put.
 *
 * @module domains/player/__tests__/components/queue-scroll
 */
import { QueueColumnView } from '@player/components/QueueColumn'
import { scrollRowIntoView } from '@player/components/QueueColumn/scroll-current'
import { getQueueRows } from '@player/components/QueueColumn/helpers'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { makeItem, run } from '../helpers/queue'

const actions = new Proxy({}, { get: () => () => {} }) as never

const render = () => {
  const queue = run([
    {
      type: 'enqueueMany',
      items: ['a', 'b', 'c'].map((uid) => makeItem(uid)),
    },
  ])
  const host = document.createElement('div')
  host.innerHTML = renderToStaticMarkup(
    <QueueColumnView
      {...getQueueRows(queue)}
      moreLabel="Loading more as you watch"
      crossfadeSeconds={0}
      actions={actions}
    />
  )
  return host
}

describe('QueueColumnView layout', () => {
  it('scrolls the list region only, bounded, handing the wheel to the page at its ends', () => {
    const list = render().querySelector('[data-queue-list]')
    expect(list?.className).toContain('overflow-y-auto')
    expect(list?.className).toContain('min-h-0')
    // Contained overscroll left the wheel stuck on the list at its top or
    // bottom until the pointer moved; at its ends the page scrolls on.
    expect(list?.className).not.toContain('overscroll-contain')
    expect(list?.textContent).toContain('Now playing')
  })

  it('keeps the heading, controls and footer outside the list', () => {
    const host = render()
    const list = host.querySelector('[data-queue-list]') as Element
    const heading = [...host.querySelectorAll('h2')].find(
      (node) => node.textContent === 'Queue'
    )
    const footer = [...host.querySelectorAll('p')].find((node) =>
      node.textContent?.includes('Loading more')
    )
    expect(heading && list.contains(heading)).toBe(false)
    expect(footer && list.contains(footer)).toBe(false)
    expect(host.querySelector('[data-queue-controls]')).not.toBeNull()
    expect(list.contains(host.querySelector('[data-queue-controls]'))).toBe(
      false
    )
  })
})

describe('scrollRowIntoView', () => {
  const setup = (rowTop: number, rowBottom: number) => {
    const container = document.createElement('div')
    const row = document.createElement('div')
    container.getBoundingClientRect = () =>
      ({ top: 100, bottom: 300, height: 200 }) as DOMRect
    row.getBoundingClientRect = () =>
      ({ top: rowTop, bottom: rowBottom, height: 40 }) as DOMRect
    container.scrollTop = 50
    container.scrollTo = vi.fn() as never
    return { container, row }
  }

  it('scrolls up to a row above the viewport, inside the container', () => {
    const { container, row } = setup(60, 100)
    scrollRowIntoView(container, row, false)
    expect(container.scrollTo).toHaveBeenCalledWith({
      top: 10,
      behavior: 'auto',
    })
  })

  it('scrolls down to a row below it, smooth when motion is allowed', () => {
    const { container, row } = setup(280, 320)
    scrollRowIntoView(container, row, true)
    expect(container.scrollTo).toHaveBeenCalledWith({
      top: 70,
      behavior: 'smooth',
    })
  })

  it('does nothing for a visible row', () => {
    const { container, row } = setup(150, 190)
    scrollRowIntoView(container, row, true)
    expect(container.scrollTo).not.toHaveBeenCalled()
  })
})
