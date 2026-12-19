import { describe, expect, it } from 'vitest'
import { run } from './helpers'
import { ctx } from './helpers'

describe('max-lines', () => {
  const id = 'max-lines'
  const long = `${'const a = 1\n'.repeat(151)}`
  it('flags >150 lines in non-test code', () => {
    expect(run(id, 'src/a.ts', long)).toEqual([151])
  })
  it('allows 150 lines and tests', () => {
    expect(run(id, 'src/a.ts', 'const a = 1\n'.repeat(150))).toEqual([])
    expect(run(id, 'src/__tests__/a.test.ts', long)).toEqual([])
  })
})

describe('kebab-case-files', () => {
  const id = 'kebab-case-files'
  it('flags PascalCase .astro/.ts and folders', () => {
    expect(run(id, 'src/x/FooBar.astro', '')).toEqual([1])
    expect(run(id, 'src/x/fooBar.ts', '')).toEqual([1])
    const paths = ['src/FooDir/a.ts']
    expect(run(id, paths[0], '', { ...ctx, allPaths: paths })).toEqual([1])
  })
  it('allows PascalCase folders holding a tsx component and use* hooks', () => {
    const paths = [
      'src/x/MiniPlayer/MiniPlayerView.tsx',
      'src/x/MiniPlayer/useSeek.ts',
    ]
    const c = { ...ctx, allPaths: paths }
    for (const p of paths) expect(run(id, p, '', c)).toEqual([])
    const bad = ['src/x/Foo/Bar.astro']
    expect(run(id, bad[0], '', { ...ctx, allPaths: bad })).toEqual([1, 1])
    expect(run(id, 'src/x/useSeek.ts', '')).toEqual([1])
  })
  it('allows kebab, PascalCase tsx and the exemptions', () => {
    expect(run(id, 'src/x/foo-bar.astro', '')).toEqual([])
    expect(run(id, 'src/x/foo.test.ts', '')).toEqual([])
    expect(run(id, 'src/x/FooBar.tsx', '')).toEqual([])
    expect(run(id, 'src/pages/[id]/[...tab].astro', '')).toEqual([])
    expect(run(id, 'src/x/_private.ts', '')).toEqual([])
    expect(run(id, 'src/x/index.ts', '')).toEqual([])
    expect(run(id, 'src/env.d.ts', '')).toEqual([])
  })
})
