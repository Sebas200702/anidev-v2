/**
 * Adaptation ranges: a neutral bar, the accent line on the latest season.
 *
 * @module domains/manga/__tests__/components/manga-adaptation-row
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const read = (file: string) =>
  readFileSync(
    join(process.cwd(), 'src/domains/manga/components/manga-adaptation', file),
    'utf8'
  )

describe('adaptation row', () => {
  it('draws a neutral bar', () => {
    const row = read('adaptation-row.astro')

    expect(row).not.toContain('bg-brand')
    // biome-ignore lint/suspicious/noTemplateCurlyInString: the source text
    expect(row).toContain('left:${left}%;width:${width}%')
    expect(row).toContain('var(--color-brand-400)')
  })

  it('marks the latest season as the current one', () => {
    expect(read('manga-adaptation.astro')).toContain(
      'current={index === view.ranges.length - 1}'
    )
  })
})
