// @vitest-environment happy-dom
/**
 * Now playing stays put; Up next and History each scroll on their own and
 * share the column; header and footer stay put.
 *
 * @module domains/player/__tests__/components/queue-scroll
 */
import { QueueColumnView } from '@player/components/QueueColumn'
import { getQueueRows } from '@player/components/QueueColumn/helpers'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { makeItem, run } from '@player/__tests__/helpers/queue'

const actions = new Proxy({}, { get: () => () => {} }) as never

const render = () => {
  const queue = run([
    {
      type: 'enqueueMany',
      items: ['a', 'b', 'c', 'd'].map((uid) => makeItem(uid)),
    },
    { type: 'next', reason: 'user' },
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
  it('gives Up next and History each their own scroll and share', () => {
    const list = render().querySelector('[data-queue-list]') as Element
    expect(list.className).toContain('min-h-0')
    const sections = [...list.querySelectorAll('section')]
    const byTitle = (title: string) =>
      sections.find((node) =>
        node.querySelector('h3')?.textContent?.startsWith(title)
      )
    const upNext = byTitle('Up next')
    const history = byTitle('History')
    expect(upNext?.className).toContain('flex-[3_1_0%]')
    expect(history?.className).toContain('flex-[2_1_0%]')
    for (const group of [upNext, history]) {
      const scroller = group?.querySelector('ul')?.parentElement
      expect(scroller?.className).toContain('overflow-y-auto')
      // At its ends the wheel goes on to the page.
      expect(scroller?.className).not.toContain('overscroll-contain')
    }
    expect(byTitle('Now playing')?.querySelector('.overflow-y-auto')).toBeNull()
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
