import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const source = readFileSync(
  resolve(
    process.cwd(),
    'src/domains/anime/components/anime-info-aside/anime-info-aside.astro'
  ),
  'utf8'
)

describe('AnimeInfoAside label column', () => {
  it('no longer fixes the label column width', () => {
    expect(source).not.toContain('grid-cols-[6.75rem')
  })

  it('sizes the column to the widest label via subgrid rows', () => {
    expect(source).toContain('grid-cols-[auto_minmax(0,1fr)]')
    expect(source).toContain('grid-cols-subgrid')
  })
})
