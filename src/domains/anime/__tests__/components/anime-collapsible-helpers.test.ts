import { describe, expect, it } from 'vitest'
import { splitSynopsis } from '@anime/components/anime-synopsis/helpers'
import { partitionThemeRows } from '@anime/components/anime-themes/helpers'
import type { ThemeRow } from '@anime/components/anime-themes/types'

const row = (label: string): ThemeRow => ({ label, song: label, url: '' })

describe('splitSynopsis', () => {
  it('separates the trailing source credit from the body', () => {
    expect(
      splitSynopsis('Spike hunts bounties.\n\n[Written by MAL Rewrite]')
    ).toEqual({
      body: 'Spike hunts bounties.',
      credit: 'Written by MAL Rewrite',
      isLong: false,
    })
  })

  it('keeps a synopsis without credit intact', () => {
    expect(splitSynopsis('Short text.')).toEqual({
      body: 'Short text.',
      credit: undefined,
      isLong: false,
    })
  })

  it('flags bodies long enough to need a read-more toggle', () => {
    expect(splitSynopsis('a'.repeat(400)).isLong).toBe(true)
  })
})

describe('partitionThemeRows', () => {
  it('shows the first rows and collapses the rest', () => {
    const rows = ['OP 1', 'ED 1', 'ED 2', 'ED 3', 'ED 4'].map(row)
    const { visible, hidden } = partitionThemeRows(rows)
    expect(visible.map(({ label }) => label)).toEqual([
      'OP 1',
      'ED 1',
      'ED 2',
      'ED 3',
    ])
    expect(hidden.map(({ label }) => label)).toEqual(['ED 4'])
  })

  it('collapses nothing when every row fits', () => {
    const rows = ['OP 1', 'ED 1'].map(row)
    expect(partitionThemeRows(rows)).toEqual({ visible: rows, hidden: [] })
  })
})
