/**
 * Unit tests for the chapter polling logic (backoff, deadline, outcome).
 *
 * @module domains/manga/__tests__/utils/chapter-polling
 */
import { describe, expect, it, vi } from 'vitest'
import { nextPollDelay, pollChapters } from '../../utils/chapter-polling'
import type { PollableState } from '../../utils/chapter-polling'

const chapter = (language: string) => ({ language })
const state = (
  languages: string[],
  pending: boolean,
  chapters: { language: string }[] = []
): PollableState => ({
  chapters,
  languages: languages.map((language) => ({ language, count: 1 })),
  pending,
})

const harness = (responses: (PollableState | null)[]) => {
  let clock = 0
  const sleeps: number[] = []
  const fetchState = vi.fn(async () => responses.shift() ?? null)
  return {
    sleeps,
    fetchState,
    options: {
      fetchState,
      now: () => clock,
      sleep: async (ms: number) => {
        sleeps.push(ms)
        clock += ms
      },
      deadlineMs: 20_000,
    },
  }
}

describe('nextPollDelay', () => {
  it('grows with each attempt and stops at the cap', () => {
    const delays = [0, 1, 2, 3, 4, 10].map(nextPollDelay)
    expect(delays[1]).toBeGreaterThan(delays[0] as number)
    expect(delays[2]).toBeGreaterThan(delays[1] as number)
    expect(delays[5]).toBe(delays[4])
  })
})

describe('pollChapters', () => {
  it('is ready at once when chapters are there and nothing is pending', async () => {
    const run = harness([state(['es'], false, [chapter('es')])])
    const result = await pollChapters({ ...run.options, language: 'es' })
    expect(result.outcome).toBe('ready')
    expect(run.sleeps).toEqual([])
  })

  it('settles as soon as the wanted chapters exist, even if still pending', async () => {
    const run = harness([state(['es'], true, [chapter('es')])])
    const result = await pollChapters({ ...run.options, language: 'es' })
    expect(result.outcome).toBe('ready')
    expect(run.sleeps).toEqual([])
  })

  it('is empty at once when it settled with nothing stored', async () => {
    const run = harness([state([], false)])
    expect((await pollChapters(run.options)).outcome).toBe('empty')
    expect(run.fetchState).toHaveBeenCalledTimes(1)
  })

  it('keeps asking with a growing delay while pending, then becomes ready', async () => {
    const run = harness([
      state([], true),
      state([], true),
      state(['es'], false, [chapter('es')]),
    ])
    const result = await pollChapters({ ...run.options, language: 'es' })
    expect(result.outcome).toBe('ready')
    expect(run.sleeps).toHaveLength(2)
    expect(run.sleeps[1]).toBeGreaterThan(run.sleeps[0] as number)
  })

  it('does not take chapters of another language as the wanted one', async () => {
    const run = harness([state(['en'], false, [chapter('en')])])
    const result = await pollChapters({ ...run.options, language: 'es' })
    expect(result.outcome).toBe('empty')
  })

  it('reports every state it sees', async () => {
    const run = harness([
      state([], true),
      state(['es'], false, [chapter('es')]),
    ])
    const onState = vi.fn()
    await pollChapters({ ...run.options, language: 'es', onState })
    expect(onState).toHaveBeenCalledTimes(2)
  })

  it('gives up as empty once the deadline passes', async () => {
    const run = harness(Array.from({ length: 50 }, () => state([], true)))
    const result = await pollChapters(run.options)
    expect(result.outcome).toBe('empty')
    expect(run.sleeps.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(28_000)
  })

  it('treats a failed request like pending until the deadline', async () => {
    const run = harness([null, null, state(['es'], false, [chapter('es')])])
    const result = await pollChapters({ ...run.options, language: 'es' })
    expect(result.outcome).toBe('ready')
  })

  it('stops when aborted', async () => {
    const run = harness([state([], true), state([], true)])
    const controller = new AbortController()
    const result = await pollChapters({
      ...run.options,
      sleep: async () => controller.abort(),
      signal: controller.signal,
    })
    expect(result.outcome).toBe('aborted')
  })
})
