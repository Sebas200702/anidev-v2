/**
 * Chapter and related rows of the manga page on the shared row.
 *
 * @module domains/manga/__tests__/components/manga-row-cards
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { toRelatedRows } from '@manga/components/manga-related/helpers'

const read = (path: string) =>
  readFileSync(join(process.cwd(), 'src', path), 'utf8')
const row = read(
  'domains/manga/components/manga-chapter-list/chapter-row.astro'
)

describe('chapter row', () => {
  it('is a neutral card row with a small book thumb', () => {
    expect(row).toContain('card-row')
    expect(row).toContain('card-thumb card-thumb-book')
    expect(row).not.toContain('bg-brand-950')
  })

  it('keeps what the progress and launch scripts read', () => {
    for (const hook of [
      'data-chapter-row',
      'data-chapter-id',
      'data-chapter-number',
      'data-[state=current]',
      'group-data-[state=read]/row',
      '<QueueAddButton',
    ])
      expect(row).toContain(hook)
  })

  it('marks the current row with the accent line', () => {
    expect(read('styles/card-row.css')).toContain(
      '.card-row[data-state="current"]'
    )
  })
})

describe('manga related rows', () => {
  it('lead the meta line with the relation', () => {
    const [result] = toRelatedRows([
      {
        key: 'manga-1',
        label: 'Sequel',
        row: { meta: 'Manga · 1989' } as never,
      },
    ])

    expect(result.meta).toBe('Sequel · Manga · 1989')
    expect(result.subtitle).toBeUndefined()
  })
})
