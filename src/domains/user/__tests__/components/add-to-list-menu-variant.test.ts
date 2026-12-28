import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const read = (file: string) =>
  readFileSync(
    resolve(process.cwd(), 'src/domains/user/components/add-to-list', file),
    'utf8'
  )

describe('AddToList menu variant', () => {
  it('declares the variant prop', () => {
    expect(read('types.ts')).toContain("variant?: 'default' | 'menu'")
  })

  it('passes the variant down to both states', () => {
    const source = read('add-to-list.astro')
    expect(source).toContain('variant={variant}')
  })

  it('renders the sign-in link as a menu row', () => {
    const source = read('sign-in-prompt.astro')
    expect(source).toContain("variant === 'menu'")
    expect(source).toContain('min-h-11')
    expect(source).toContain('hover:bg-brand-950')
    expect(source).toContain('data-sign-in-link')
  })

  it('renders the list form under a menu-row header', () => {
    const source = read('list-form.astro')
    expect(source).toContain("variant === 'menu'")
    expect(source).toContain('px-3 pb-2')
    expect(source).toContain('data-list-submit')
    expect(source).toContain('data-list-remove')
  })

  it('keeps the "Add to list" accessible name on the menu link', () => {
    const source = read('sign-in-prompt.astro')
    // biome-ignore lint/suspicious/noTemplateCurlyInString: literal source text asserted in the .astro file
    expect(source).toContain('aria-label={t(`${SUBMIT_LABELS.add}')
  })
})
