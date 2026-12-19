// biome-ignore-all lint/suspicious/noTemplateCurlyInString: fixtures hold template-literal text
import { describe, expect, it } from 'vitest'
import { run } from './helpers'

describe('no-literal-cache-version', () => {
  const id = 'no-literal-cache-version'
  it('flags literal versions in string and template literals', () => {
    expect(run(id, 'src/a.ts', "const k = 'anime:full:v5:1'")).toEqual([1])
    expect(run(id, 'src/a.ts', 'const k = `anime:v2:${id}`')).toEqual([1])
  })
  it('allows CACHE_VERSIONS, the version homes and tests', () => {
    expect(
      run(id, 'src/a.ts', 'const k = `a:v${CACHE_VERSIONS.a}:${id}`')
    ).toEqual([])
    expect(run(id, 'src/lib/cache/versions.ts', "const k = 'a:v1:'")).toEqual(
      []
    )
    expect(
      run(id, 'src/lib/cache/key-prefixes.ts', "const k = 'a:v1:'")
    ).toEqual([])
    expect(run(id, 'src/__tests__/a.test.ts', "const k = 'a:v1:'")).toEqual([])
    expect(
      run(id, 'src/layouts/base-layout.astro', "const k = 'shell:v1'")
    ).toEqual([])
    expect(
      run(id, 'src/layouts/base-layout.astro', "const k = 'shell:v1'")
    ).toEqual([])
  })
})

describe('public-cache-forbidden-route', () => {
  const id = 'public-cache-forbidden-route'
  const get = 'export const GET = withPublicCache(SHORT)(h)'
  it('flags forbidden route families', () => {
    for (const p of [
      'src/pages/api/stream/[...path].ts',
      'src/pages/api/user/me.ts',
      'src/pages/api/manga/[malId]/chapters.ts',
      'src/pages/api/music/[id]/lyrics.ts',
    ])
      expect(run(id, p, get)).toEqual([1])
  })
  it('flags a non-GET export', () => {
    const src = `${get}\nexport const POST = withPublicCache(SHORT)(h)`
    expect(run(id, 'src/pages/api/anime/index.ts', src)).toEqual([2])
  })
  it('allows GET on a public route', () => {
    expect(run(id, 'src/pages/api/anime/index.ts', get)).toEqual([])
  })
})
