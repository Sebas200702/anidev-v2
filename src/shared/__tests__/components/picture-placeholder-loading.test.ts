import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const source = readFileSync(
  fileURLToPath(
    new URL('../../components/picture/picture.astro', import.meta.url)
  ),
  'utf8'
)

const placeholderTag = () => {
  const start = source.indexOf('js-placeholder')
  const open = source.lastIndexOf('<img', start)
  return source.slice(open, source.indexOf('/>', start))
}

describe('Picture blur placeholder loading', () => {
  it('shares the main image loading value (lazy unless banner/eager)', () => {
    expect(placeholderTag()).toContain('loading={imageLoading}')
  })

  it('never hard-codes an eager placeholder', () => {
    expect(placeholderTag()).not.toContain('loading="eager"')
  })

  it('derives imageLoading from the loading prop, eager only for banners', () => {
    expect(source).toContain(
      "const imageLoading = loading ?? (isBanner ? 'eager' : 'lazy')"
    )
  })
})
