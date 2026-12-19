import { describe, expect, it } from 'vitest'
import { run } from './helpers'

const astro = (frontmatter: string, markup: string) =>
  `---\n${frontmatter}\n---\n${markup}`

describe('no-raw-img', () => {
  const id = 'no-raw-img'
  it('flags <img in astro and tsx', () => {
    expect(run(id, 'src/a.astro', astro('', '<img src="x" />'))).toEqual([4])
    expect(run(id, 'src/A.tsx', 'const a = <img src="x" />')).toEqual([1])
  })
  it('allows the Picture implementations and comments', () => {
    expect(
      run(id, 'src/shared/components/picture/picture.astro', '<img />')
    ).toEqual([])
    expect(
      run(id, 'src/shared/components/picture/Picture.tsx', '<img />')
    ).toEqual([])
    expect(
      run(id, 'src/a.astro', astro('/** `<img sizes>` */', '<p />'))
    ).toEqual([])
  })
})

describe('no-arbitrary-text-size', () => {
  const id = 'no-arbitrary-text-size'
  it('flags px and rem sizes, with variants', () => {
    expect(run(id, 'src/a.astro', '<p class="text-[11px]" />')).toEqual([1])
    expect(run(id, 'src/a.ts', "'md:text-[0.8rem] x'")).toEqual([1])
  })
  it('allows tokens, colors and styles', () => {
    expect(
      run(id, 'src/a.astro', '<p class="text-11 text-[var(--x)]" />')
    ).toEqual([])
    expect(run(id, 'src/styles/a.css.ts', "'text-[11px]'")).toEqual([])
  })
})

describe('no-raw-white-black', () => {
  const id = 'no-raw-white-black'
  it('flags white/black utilities', () => {
    expect(
      run(
        id,
        'src/a.astro',
        '<p class="bg-white text-black/50 hover:border-white" />'
      )
    ).toEqual([1, 1, 1])
  })
  it('allows tokens and similar names', () => {
    expect(
      run(id, 'src/a.astro', '<p class="bg-surface text-on-white-ish" />')
    ).toEqual([])
  })
})

describe('no-raw-color-literal', () => {
  const id = 'no-raw-color-literal'
  it('flags hex and color functions', () => {
    expect(run(id, 'src/a.astro', '<p style="color:#fff" />')).toEqual([1])
    expect(run(id, 'src/A.tsx', "const c = 'rgb(0 0 0)'")).toEqual([1])
    expect(
      run(id, 'src/a.astro', '<i class="from-[oklch(0.5 0 0)]" />')
    ).toEqual([1])
  })
  it('allows anchors, entities, styles and tests', () => {
    expect(
      run(id, 'src/a.astro', '<a href="#add">x</a> &#123; <a id="#fad" />')
    ).toEqual([])
    expect(run(id, 'src/__tests__/a.test.ts', "'#fff'")).toEqual([])
  })
})

describe('outline-needs-focus', () => {
  const id = 'outline-needs-focus'
  it('flags outline-none alone', () => {
    expect(
      run(id, 'src/a.astro', '<input class="outline-none px-2" />')
    ).toEqual([1])
  })
  it('allows a focus-visible style or tabindex -1', () => {
    expect(
      run(
        id,
        'src/a.astro',
        '<input class="outline-none focus-visible:outline-2" />'
      )
    ).toEqual([])
    expect(
      run(id, 'src/a.astro', '<div tabindex="-1" class="outline-none" />')
    ).toEqual([])
  })
})

describe('no-tabler-in-astro', () => {
  const id = 'no-tabler-in-astro'
  it('flags tabler in .astro only', () => {
    const src = "import { IconX } from '@tabler/icons-react'"
    expect(run(id, 'src/a.astro', astro(src, ''))).toEqual([2])
    expect(run(id, 'src/A.tsx', src)).toEqual([])
  })
})

describe('no-style-block', () => {
  const id = 'no-style-block'
  it('flags <style> blocks', () => {
    expect(run(id, 'src/a.astro', astro('', '<style>p{}</style>'))).toEqual([4])
  })
  it('allows set:html and is:inline in base-layout', () => {
    expect(
      run(id, 'src/a.astro', astro('', '<style set:html={css} />'))
    ).toEqual([])
    expect(
      run(id, 'src/layouts/base-layout.astro', '<style is:inline>p{}</style>')
    ).toEqual([])
    expect(run(id, 'src/a.astro', '<style is:inline>p{}</style>')).toEqual([1])
  })
})

describe('component-props-typed', () => {
  const id = 'component-props-typed'
  it('flags untyped Astro.props outside pages', () => {
    expect(
      run(id, 'src/c.astro', astro('const { a } = Astro.props', ''))
    ).toEqual([2])
  })
  it('allows interface/type Props and pages', () => {
    expect(
      run(
        id,
        'src/c.astro',
        astro('interface Props {}\nconst p = Astro.props', '')
      )
    ).toEqual([])
    expect(
      run(
        id,
        'src/c.astro',
        astro('type Props = {}\nconst p = Astro.props', '')
      )
    ).toEqual([])
    expect(
      run(id, 'src/pages/p.astro', astro('const p = Astro.props', ''))
    ).toEqual([])
  })
  it('allows imported Props types and typed casts', () => {
    for (const head of [
      "import type { Props } from './types'",
      "import type { FooProps as Props } from './types'",
      "import type { FooProps } from './types'\nconst p = Astro.props as FooProps",
    ])
      expect(
        run(
          id,
          'src/c.astro',
          astro(`${head}\nconst p = Astro.props as Props`, '')
        )
      ).toEqual([])
  })
})
