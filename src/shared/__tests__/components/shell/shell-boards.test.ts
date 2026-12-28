import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { footerMessages } from '@components/footer/messages'

const src = join(process.cwd(), 'src')
const read = (path: string) =>
  existsSync(join(src, path)) ? readFileSync(join(src, path), 'utf8') : ''
const header = read('layouts/components/header/header.astro')
const footer = ['footer', 'footer-brand', 'footer-legal']
  .map((name) => read(`shared/components/footer/${name}.astro`))
  .concat(read('shared/components/footer/messages.ts'))
  .join('\n')
const styles = read('styles/pixel-edge.css')
const tabs = read('shared/components/bottom-nav/bottom-nav.astro')

describe('header board (variant C)', () => {
  it('has no utility strip', () => {
    expect(header).not.toMatch(/UtilityStrip|data-header-collapsible/)
    expect(
      existsSync(
        join(src, 'layouts/components/header/header-utility-strip.astro')
      )
    ).toBe(false)
  })

  it('draws the pixel edge behind the logo', () => {
    expect(header).toContain('header-edge')
    expect(styles).toContain('.header-edge::before')
  })

  it('keeps the hooks scripts and specs use', () => {
    for (const hook of [
      'data-header',
      'data-state="full"',
      'data-quick-search-open',
      'data-auth-slot',
      'aria-current',
    ])
      expect(header).toContain(hook)
  })
})

describe('footer board (variant C)', () => {
  it('draws the pixel edge under the brand column, with no diagonal', () => {
    expect(footer).toContain('footer-edge')
    expect(styles).toContain('var(--color-brand-950)')
    expect(styles).not.toMatch(/polygon|skew|rotate/)
  })

  it('writes the year, the authors and the version from real values', () => {
    expect(footer).toContain('new Date().getFullYear()')
    expect(footer).toContain('Made by Santy and Sebas')
    expect(footer).toContain('v{APP_VERSION}')
    expect(footer).not.toContain('Data from')
  })

  it('switches language from the footer, with full page loads', () => {
    expect(footer).toContain('LOCALES.map')
    expect(footer).toContain('hreflang={tag}')
    expect(footer).toContain('data-astro-reload')
    expect(footerMessages('es-419').Legal).toBe('Legal')
    expect(footerMessages('es-419').Browse).toBe('Explorar')
  })
})

describe('phone tab bar', () => {
  it('marks the current tab with a brand plate instead of a rule', () => {
    expect(tabs).toContain('aria-[current=page]:before:bg-brand-950')
    expect(tabs).not.toContain('bg-editorial-accent')
  })
})
