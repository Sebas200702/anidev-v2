import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { SectionHeadingView } from '@components/section-heading/SectionHeadingView'

const src = join(process.cwd(), 'src')
const read = (path: string) => readFileSync(join(src, path), 'utf8')

describe('section heading', () => {
  const markup = renderToStaticMarkup(
    <SectionHeadingView headingId="h" title="Staff" kanji="スタッフ" />
  )

  it('draws the title and then the kanji inside the heading', () => {
    expect(markup).toMatch(/<h2[^>]*>.*Staff.*スタッフ.*<\/h2>/)
  })

  it('draws no emblem and no margin spine', () => {
    expect(markup).not.toContain('<svg')
    expect(markup).not.toContain('section-spine')
    const astro = read(
      'shared/components/section-heading/section-heading.astro'
    )
    expect(astro).not.toMatch(/PixelEmblem|section-spine|section-emblem/)
  })

  it('keeps nothing of the margin placement in the styles', () => {
    const css = readdirSync(join(src, 'styles'))
      .filter((file) => /^(section-heading|hero-kicker|showcase)/.test(file))
      .map((file) => read(`styles/${file}`))
      .join('\n')
    expect(css).not.toMatch(/spine|section-emblem|vertical-rl/)
    expect(css).toContain('--color-brand-600')
  })

  it('widens no home block to hang a heading in the margin', () => {
    expect(read('pages/index.astro')).not.toMatch(/-ml-12|pl-12/)
  })
})
