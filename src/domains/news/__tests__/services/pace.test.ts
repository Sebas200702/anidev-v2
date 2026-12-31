import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { freshMinute, notePageRequest } from '@news/services/composer/pace'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

const isDone = () => {
  const seen = { done: false }
  freshMinute().then(() => {
    seen.done = true
  })
  return seen
}

describe('freshMinute', () => {
  it('waits for nothing when no request just left', async () => {
    const seen = isDone()
    await vi.advanceTimersByTimeAsync(0)
    expect(seen.done).toBe(true)
  })

  it('gives the next story a minute after the last request', async () => {
    notePageRequest()
    await vi.advanceTimersByTimeAsync(20_000)
    const seen = isDone()
    await vi.advanceTimersByTimeAsync(39_999)
    expect(seen.done).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    expect(seen.done).toBe(true)
  })
})
