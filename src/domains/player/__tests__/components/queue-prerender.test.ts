/**
 * The queue is painted from the saved snapshot before the shell hydrates.
 *
 * @module domains/player/__tests__/components/queue-prerender
 */
import { renderQueuePrerender } from '@player/components/QueueColumn/prerender'
import { describe, expect, it } from 'vitest'
import { makeItem, run } from '../helpers/queue'

const queueOf = (count: number) =>
  run([
    {
      type: 'enqueueMany',
      items: Array.from({ length: count }, (_, index) => ({
        ...makeItem(`u${index}`),
        title: index === 1 ? '<b>Odd</b> & "title"' : `Song ${index}`,
      })),
    },
  ])

describe('renderQueuePrerender', () => {
  it('renders every upcoming row synchronously', () => {
    const html = renderQueuePrerender(queueOf(101))
    expect(html.match(/data-queue-prerender-row/g)).toHaveLength(100)
    expect(html).toContain('Up next · 100')
  })

  it('escapes titles', () => {
    const html = renderQueuePrerender(queueOf(3))
    expect(html).not.toContain('<b>Odd</b>')
    expect(html).toContain('&lt;b&gt;Odd&lt;/b&gt; &amp; &quot;title&quot;')
  })

  it('renders nothing for an empty queue', () => {
    expect(renderQueuePrerender(queueOf(0))).toBe('')
  })
})
