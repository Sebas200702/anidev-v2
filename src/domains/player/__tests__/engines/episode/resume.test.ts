import { resolveResume } from '@player/engines/episode/resume'
import { describe, expect, it } from 'vitest'

describe('resolveResume', () => {
  it('auto resumes and offers the short "from the start" ticket', () => {
    expect(resolveResume('auto', 242, 1440)).toEqual({
      startAt: 242,
      savedAt: 242,
      prompt: 'ticket',
    })
  })

  it('ask resumes and raises the compact card', () => {
    expect(resolveResume('ask', 242, 1440).prompt).toBe('ask')
  })

  it('start never resumes and shows nothing', () => {
    expect(resolveResume('start', 242, 1440)).toEqual({
      startAt: 0,
      savedAt: 0,
      prompt: 'none',
    })
  })

  it('ignores tiny progress and finished episodes', () => {
    expect(resolveResume('auto', 4, 1440).startAt).toBe(0)
    expect(resolveResume('auto', 1430, 1440).startAt).toBe(0)
    expect(resolveResume('auto', 1430).startAt).toBe(1430)
  })
})
