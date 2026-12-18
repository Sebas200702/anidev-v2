import { describe, expect, it } from 'vitest'
import { DEFAULT_PREFS } from '@player/constants'
import type { PlayerPrefs } from '@player/types'
import {
  formatKey,
  getRowKeys,
  resetSection,
} from '@player/utils/prefs-sections/util'

const changed = {
  ...DEFAULT_PREFS,
  crossfadeSeconds: 9,
  floatOnScroll: !DEFAULT_PREFS.floatOnScroll,
  subtitles: { ...DEFAULT_PREFS.subtitles, size: 99 },
  enhance: { ...DEFAULT_PREFS.enhance, sharpen: 99 },
  mini: { ...DEFAULT_PREFS.mini, width: 1234 },
} as unknown as PlayerPrefs

describe('resetSection', () => {
  it('restores playback fields but keeps other mini fields', () => {
    const out = resetSection(changed, 'playback')
    expect(out.crossfadeSeconds).toBe(DEFAULT_PREFS.crossfadeSeconds)
    expect(out.floatOnScroll).toBe(DEFAULT_PREFS.floatOnScroll)
    expect(out.mini.width).toBe(DEFAULT_PREFS.mini.width)
    expect(out.subtitles).toBe(changed.subtitles)
  })

  it('restores subtitles only', () => {
    const out = resetSection(changed, 'subtitles')
    expect(out.subtitles).toEqual(DEFAULT_PREFS.subtitles)
    expect(out.crossfadeSeconds).toBe(9)
  })

  it('restores the image section', () => {
    const out = resetSection(changed, 'image')
    expect(out.enhance).toEqual(DEFAULT_PREFS.enhance)
    expect(out.subtitles).toBe(changed.subtitles)
  })

  it.each(['shortcuts', 'reader'] as const)('leaves %s untouched', (id) => {
    expect(resetSection(changed, id)).toBe(changed)
  })
})

describe('formatKey', () => {
  it.each([
    [' ', 'Space'],
    ['ArrowUp', 'ArrowUp'],
    ['1', '1'],
    ['N', 'Shift+N'],
    ['n', 'N'],
  ])('%j reads %s', (key, label) => {
    expect(formatKey(key)).toBe(label)
  })
})

describe('getRowKeys', () => {
  it('keeps the default keys without chosen ones', () => {
    expect(getRowKeys({ label: 'x', keys: ['A', 'B'] }, {})).toEqual(['A', 'B'])
  })

  it('swaps in the chosen key of the last actions', () => {
    const row = {
      label: 'x',
      keys: ['Space', 'k'],
      actions: ['playPause'],
    } as never
    expect(getRowKeys(row, { playPause: 'p' } as never)).toEqual(['Space', 'P'])
  })
})
