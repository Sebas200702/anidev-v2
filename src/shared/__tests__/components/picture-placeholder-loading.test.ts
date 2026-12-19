import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const source = readFileSync(
  fileURLToPath(
    new URL('../../components/picture/picture.astro', import.meta.url)
  ),
  'utf8'
)

describe('Picture placeholder', () => {
  it('renders no second LQIP <img> (the hatch plate is the placeholder)', () => {
    expect(source).not.toContain('js-placeholder')
    expect(source.match(/<img\s/g)).toHaveLength(1)
  })

  it('keeps the --plate background for the loading state', () => {
    expect(source).toContain('--plate')
    expect(source).toContain('media-plate')
  })

  it('derives imageLoading from the loading prop, eager only for banners', () => {
    expect(source).toContain(
      "const imageLoading = loading ?? (isBanner ? 'eager' : 'lazy')"
    )
  })
})
