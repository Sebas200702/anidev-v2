import { describe, expect, it } from 'vitest'
import { run } from './helpers'

describe('no-relative-parent-import', () => {
  const id = 'no-relative-parent-import'
  it('flags ../ in import, export, dynamic import and vi.mock', () => {
    const src = [
      "import a from '../a'",
      "export * from '../b'",
      "const c = await import('../c')",
      "vi.mock('../d')",
      "await vi.importActual('../e')",
      "vi.doMock('../f', () => ({}))",
    ].join('\n')
    expect(run(id, 'src/x/__tests__/t.test.ts', src)).toEqual([
      1, 2, 3, 4, 5, 6,
    ])
  })
  it('allows ./ and aliases', () => {
    expect(
      run(id, 'src/x.ts', "import a from './a'\nimport b from '@lib/b'")
    ).toEqual([])
  })
})

describe('no-bare-root-alias', () => {
  const id = 'no-bare-root-alias'
  it('flags @/ when a specific alias covers it', () => {
    expect(run(id, 'src/x.ts', "import a from '@/lib/db/client'")).toEqual([1])
  })
  it('allows @/ with no more specific alias', () => {
    expect(run(id, 'src/x.ts', "import a from '@/pages/x'")).toEqual([])
  })
})

describe('no-package-json-import', () => {
  const id = 'no-package-json-import'
  it('flags package.json', () => {
    expect(run(id, 'src/x.ts', "import p from '../../package.json'")).toEqual([
      1,
    ])
  })
  it('allows other json', () => {
    expect(run(id, 'src/x.ts', "import p from './data.json'")).toEqual([])
  })
})

describe('barrel-import', () => {
  const id = 'barrel-import'
  it('flags a deep import into another unit', () => {
    const src = "import { x } from '@anime/services/room/access'"
    expect(run(id, 'src/domains/anime/services/other/service.ts', src)).toEqual(
      [1]
    )
  })
  it('allows imports inside the same unit, barrels and tests', () => {
    const src = "import { x } from '@anime/services/room/access'"
    expect(run(id, 'src/domains/anime/services/room/b.ts', src)).toEqual([])
    expect(
      run(id, 'src/domains/anime/services/other/__tests__/t.test.ts', src)
    ).toEqual([])
    expect(
      run(id, 'src/y.ts', "import { x } from '@anime/services/room'")
    ).toEqual([])
  })
})
