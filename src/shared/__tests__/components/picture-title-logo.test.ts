import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const source = readFileSync(
  fileURLToPath(
    new URL('../../components/picture/picture.astro', import.meta.url)
  ),
  'utf8'
)

const mainImgTag = () => {
  const start = source.lastIndexOf('PICTURE_ATTRIBUTE')
  const open = source.lastIndexOf('<img', start)
  return source.slice(open, source.indexOf('/>', start))
}

describe('Picture title logo client-swap attributes', () => {
  it('emits data-title-logo with dark and light src attributes when isTitleLogo is true', () => {
    const img = mainImgTag()
    expect(img).toContain("'data-title-logo': ''")
    expect(img).toContain("'data-dark-src': darkLogoSrc")
    expect(img).toContain("'data-light-src': lightLogoSrc")
  })

  it('emits dark and light srcset attributes when responsive srcset is present', () => {
    const img = mainImgTag()
    expect(img).toContain("'data-dark-srcset': darkLogoSrcset")
    expect(img).toContain("'data-light-srcset': lightLogoSrcset")
  })

  it('derives light logo URL via toLightSurfaceUrl from originalUrl', () => {
    expect(source).toContain(
      'const lightLogoSrc = isTitleLogo ? toLightSurfaceUrl(originalUrl) : undefined'
    )
  })
})
