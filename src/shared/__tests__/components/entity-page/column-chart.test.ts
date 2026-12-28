import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const chart = readFileSync(
  join(process.cwd(), 'src/shared/components/entity-page/column-chart.astro'),
  'utf8'
)

describe('ColumnChart', () => {
  it('lets bars and gaps shrink so a long history fits a phone', () => {
    expect(chart).not.toContain('min-w-1')
    expect(chart).not.toContain('gap-1 ')
    expect(chart).toMatch(/column-gap: min\(0\.25rem, .*bars\.length/)
    expect(chart).toContain("'min-w-0 flex-1")
  })

  it('stays one image named by its summary', () => {
    expect(chart).toContain('role="img"')
    expect(chart).toContain('aria-label={summary}')
  })
})
