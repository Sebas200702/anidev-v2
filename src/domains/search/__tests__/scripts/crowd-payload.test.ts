/**
 * Queue payload parsing with the server schema (S29).
 *
 * @module domains/search/__tests__/scripts/crowd-payload
 */
import { describe, expect, it } from 'vitest'
import { parseEntry } from '../../../../../scripts/scene-index/crowd-payload'

const entry = (over: Record<string, unknown> = {}) =>
  JSON.stringify({
    animeId: 46,
    episode: 1,
    sourceId: '46.sun.sub',
    startMs: 0,
    endMs: 1000,
    frames: [
      { t: 0, p: '0123456789abcdef', d: 'fedcba9876543210' },
      { t: 333, p: '0123456789abcdef', d: 'fedcba9876543210' },
    ],
    ipHash: 'abc',
    receivedAt: 1,
    ...over,
  })

describe('parseEntry', () => {
  it('parses a server entry with attempts defaulting to 0', () => {
    const e = parseEntry(entry())
    expect(e?.animeId).toBe(46)
    expect(e?.frames).toHaveLength(2)
    expect(e?.attempts).toBe(0)
  })

  it('keeps the attempt counter of a requeued entry', () => {
    expect(parseEntry(entry({ attempts: 1 }))?.attempts).toBe(1)
  })

  it('rejects broken JSON, bad envelopes and frames the server would refuse', () => {
    expect(parseEntry('{nope')).toBeNull()
    expect(parseEntry(entry({ ipHash: '' }))).toBeNull()
    expect(
      parseEntry(entry({ frames: [{ t: 0, p: 'zz', d: 'fedcba9876543210' }] }))
    ).toBeNull()
    expect(
      parseEntry(
        entry({
          frames: [
            { t: 500, p: '0123456789abcdef', d: 'fedcba9876543210' },
            { t: 100, p: '0123456789abcdef', d: 'fedcba9876543210' },
          ],
        })
      )
    ).toBeNull()
  })
})
