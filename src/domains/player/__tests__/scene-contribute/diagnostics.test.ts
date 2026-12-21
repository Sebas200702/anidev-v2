/**
 * Diagnostics: recorded in production too, without URLs.
 *
 * @module domains/player/__tests__/scene-contribute/diagnostics
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  count,
  note,
  noteError,
  patch,
  resetDiagnostics,
} from '@player/scene-contribute/diagnostics'

const snapshot = () =>
  (
    window as unknown as {
      __sceneContribute: { snapshot: () => Record<string, unknown> }
    }
  ).__sceneContribute.snapshot()

describe('diagnostics outside DEV', () => {
  beforeEach(() => vi.stubGlobal('window', {}))

  it('exposes a snapshot with counters and the last ten notes', () => {
    resetDiagnostics()
    count('seen')
    for (let i = 0; i < 15; i++) note(`n${i}`)
    const s = snapshot() as { samples: { seen: number }; log: string[] }
    expect(s.samples.seen).toBe(1)
    expect(s.log).toHaveLength(10)
    expect(s.log.at(-1)).toContain('n14')
  })

  it('never keeps URLs or stream paths', () => {
    resetDiagnostics()
    patch({ target: { sourceId: 's', url: '/api/stream/s/1/sig' } })
    noteError(
      'batch',
      new Error('fetch https://x.test/api/stream/s/1/sig failed')
    )
    note('x', { u: '/api/stream/s/1/sig' })
    const text = JSON.stringify(snapshot())
    expect(text).not.toContain('sig')
    expect(text).not.toContain('x.test')
    expect(text).toContain('"sourceId":"s"')
  })
})
