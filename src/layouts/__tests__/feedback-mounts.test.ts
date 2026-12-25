/**
 * The toaster and the confirmation are part of every page, and their markup
 * carries the hooks their scripts read.
 *
 * @module layouts/__tests__/feedback-mounts
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const read = (path: string) =>
  readFileSync(new URL(path, import.meta.url), 'utf8')

const hooks = (source: string, names: readonly string[]) =>
  names.filter((name) => !source.includes(name))

describe('feedback mounts', () => {
  const layout = read('../base-layout.astro')

  it('mounts both once, on bare pages too', () => {
    expect(layout).toMatch(/^ {4}<Toaster \/>$/m)
    expect(layout).toMatch(/^ {4}<Confirm \/>$/m)
  })

  it('persists the toaster across page swaps', () => {
    const toaster = read('../../shared/components/toaster/toaster.astro')
    expect(toaster).toContain('transition:persist="toaster"')
    expect(toaster).toContain('popover="manual"')
    expect(toaster).toContain('aria-live="polite"')
    expect(toaster).toContain('aria-live="assertive"')
    expect(
      hooks(toaster, [
        'data-toaster-host',
        'data-toaster-list',
        'data-toaster-polite',
        'data-toaster-assertive',
        'data-toast-icon',
      ])
    ).toEqual([])
  })

  it('renders the confirmation parts', () => {
    const confirm = read('../../shared/components/confirm/confirm.astro')
    expect(
      hooks(
        confirm,
        [
          'dialog',
          'caret',
          'title',
          'body',
          'cancel',
          'alternative',
          'accept',
        ].map((name) => `data-confirm-${name}`)
      )
    ).toEqual([])
    expect(confirm).toContain('<dialog')
  })
})
