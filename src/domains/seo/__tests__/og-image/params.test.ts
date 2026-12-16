import { describe, expect, it } from 'vitest'
import { parseOgImagePath } from '@seo/utils/og-image/params'

describe('parseOgImagePath', () => {
  it('parses an overview card', () => {
    expect(parseOgImagePath('anime/1.png')).toEqual({
      kind: 'entity',
      section: 'anime',
      id: 1,
      tab: undefined,
    })
  })

  it('parses a tab card', () => {
    expect(parseOgImagePath('anime/1/characters.png')).toEqual({
      kind: 'entity',
      section: 'anime',
      id: 1,
      tab: 'characters',
    })
  })

  it('treats an explicit overview tab as the bare card', () => {
    expect(parseOgImagePath('manga/7/overview.png')).toEqual({
      kind: 'entity',
      section: 'manga',
      id: 7,
      tab: undefined,
    })
  })

  it('parses the branded default', () => {
    expect(parseOgImagePath('default.png')).toEqual({ kind: 'default' })
  })

  it.each([
    ['unknown section', 'novel/1.png'],
    ['unknown tab', 'anime/1/nope.png'],
    ['tab of another section', 'anime/1/appearances.png'],
    ['tab on a section without tabs', 'music/5/songs.png'],
    ['non numeric id', 'anime/abc.png'],
    ['zero id', 'anime/0.png'],
    ['id above int32', 'anime/2147483648.png'],
    ['leading zero id', 'anime/01.png'],
    ['missing extension', 'anime/1'],
    ['wrong extension', 'anime/1.jpg'],
    ['extra segment', 'anime/1/characters/x.png'],
    ['empty', ''],
    ['traversal', '../etc/passwd.png'],
  ])('rejects %s', (_label, path) => {
    expect(parseOgImagePath(path)).toBeNull()
  })
})
