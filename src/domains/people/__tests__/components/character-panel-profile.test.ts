import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const source = readFileSync(
  resolve(
    process.cwd(),
    'src/domains/people/components/character-details/panel.astro'
  ),
  'utf8'
)

describe('CharacterPanel profile section', () => {
  it('does not repeat the information facts table', () => {
    expect(source).not.toContain('<EntityInfo')
  })
})
