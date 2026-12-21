import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const source = readFileSync(
  resolve(process.cwd(), 'src/shared/components/add-to-menu/add-to-menu.astro'),
  'utf8'
)
const panel = source.slice(
  source.indexOf('<div\n    class="border-border-strong')
)

describe('AddToMenu panel', () => {
  it('does not repeat the "Add to" kicker inside the panel', () => {
    expect(panel).not.toContain('Add to\n')
    expect(panel).not.toContain('tracking-[0.18em]')
  })

  it('does not wrap the list control in a "List" section', () => {
    expect(panel).not.toMatch(/>\s*List\s*</)
    expect(panel).not.toContain('border-t')
  })

  it('keeps the Queue menu row and the slot', () => {
    expect(panel).toContain('variant="menu"')
    expect(panel).toContain('<slot />')
  })

  it('ships with zero client JavaScript', () => {
    expect(source).not.toContain('<script')
  })
})
