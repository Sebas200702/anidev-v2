/** How often a held draft is asked about, and when a round stops. */
import '@news/__tests__/services/gate-mocks'
import {
  HOUR,
  NOW,
  dueDrafts,
  failed,
  later,
  memory,
  prepareRecheck,
  row,
  settleDue,
  two,
} from '@news/__tests__/services/recheck-support'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  reading,
  readSourcePages,
  repo,
  store,
} from '@news/__tests__/services/gate-fakes'
import { recheckDue } from '@news/services/composer'

beforeEach(prepareRecheck)

describe('recheckDue attempts', () => {
  it('waits for the next day at the daily limit, no attempt', async () => {
    repo.publishedToday.mockResolvedValue(10)
    expect(await recheckDue(5)).toEqual({ checked: 0, published: 0 })
    expect(readSourcePages).not.toHaveBeenCalled()
    expect(reading).not.toHaveBeenCalled()
    expect(memory.map.size).toBe(0)
  })

  it('takes back the attempt of a limit reached while storing', async () => {
    settleDue.mockImplementation((_, __, decide) =>
      store(decide, {
        isStillShown: true,
        hasSureMain: true,
        isAdult: false,
        publishedToday: 10,
      })
    )
    await recheckDue(5)
    await recheckDue(5)
    expect(reading).toHaveBeenCalledTimes(4)
  })

  it('tries after 1 h, then every 6 h while no reader answers', async () => {
    reading.mockResolvedValue(failed)
    dueDrafts.mockResolvedValue([{ ...row, createdMs: NOW - HOUR / 2 }])
    const asked = async (hours: number) => {
      later(hours)
      await recheckDue(5)
      return reading.mock.calls.length
    }
    expect(await asked(0)).toBe(0)
    expect(await asked(0.5)).toBe(1)
    expect(await asked(5)).toBe(1)
    expect(await asked(1)).toBe(2)
    expect(await asked(6)).toBe(3)
    expect(await asked(24)).toBe(4)
  })

  it('notes the attempt before asking, so a crash never loops', async () => {
    reading.mockImplementation(async () => {
      expect(memory.map.size).toBe(1)
      return failed
    })
    await recheckDue(5)
    expect(reading).toHaveBeenCalledTimes(1)
  })

  it('asks nothing without Dragonfly', async () => {
    memory.isDown = true
    await recheckDue(5)
    expect(readSourcePages).not.toHaveBeenCalled()
    expect(reading).not.toHaveBeenCalled()
  })

  it('counts an attempt when no page opens', async () => {
    readSourcePages.mockResolvedValue({ pages: [], isSuspicious: false })
    expect(await recheckDue(5)).toEqual({ checked: 1, published: 0 })
    expect(settleDue).not.toHaveBeenCalled()
    expect(memory.map.size).toBe(1)
  })

  it.each(['exhausted', 'unavailable'])(
    'gives the attempt back on a quota %s, and waits an hour',
    async (reason) => {
      reading.mockResolvedValue({ ok: false, error: { reason } })
      dueDrafts.mockImplementation(two)
      expect(await recheckDue(5)).toEqual({ checked: 0, published: 0 })
      expect(reading).toHaveBeenCalledTimes(1)
      expect(settleDue).not.toHaveBeenCalled()
      dueDrafts.mockResolvedValue([{ ...row, id: 7, storyId: 7 }])
      reading.mockResolvedValue(failed)
      later(0.9)
      await recheckDue(5)
      expect(reading).toHaveBeenCalledTimes(1)
      later(0.1)
      await recheckDue(5)
      expect(reading).toHaveBeenCalledTimes(2)
    }
  )

  it('goes on to the next draft after a model failure', async () => {
    reading.mockResolvedValue(failed)
    dueDrafts.mockImplementation(two)
    expect(await recheckDue(5)).toEqual({ checked: 2, published: 0 })
    // The rows stay as they were, with their text.
    expect(settleDue).not.toHaveBeenCalled()
  })
})
