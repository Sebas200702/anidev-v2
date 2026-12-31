/** The line the worker logs for a round. */
import { runWorker } from '@scripts/news/worker/loop'
import { describe, expect, it, vi } from 'vitest'

const MIN = 60_000
const done = { results: [], stopped: null }

describe('news worker log', () => {
  const lineOf = async (run: unknown) => {
    const log = vi.fn()
    await runWorker({
      compose: async () => run as never,
      withLock: async (work) => ({ ran: true, value: await work() }),
      log,
      signal: new AbortController().signal,
      once: true,
      intervalMs: 30 * MIN,
      limit: 5,
    })
    return log.mock.calls[0]?.[0]
  }

  it('counts the drafts judged again and those published', async () => {
    const results = [
      { status: 'stored', isPublished: true },
      { status: 'stored', isPublished: false },
      { status: 'skipped' },
    ]
    const rechecks = { checked: 2, published: 1 }

    expect(await lineOf({ results, rechecks, stopped: 'quota' })).toBe(
      'news-worker round=done stored=2 seen=3 rechecked=2 published=2 stopped=quota'
    )
  })

  it('says zero when nothing was judged again', async () => {
    expect(await lineOf(done)).toBe(
      'news-worker round=done stored=0 seen=0 rechecked=0 published=0'
    )
  })
})
