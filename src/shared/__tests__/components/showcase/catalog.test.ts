import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { neighbours, ownerOf } from '@components/showcase/group-entries'
import { flattenProps, propText } from '@components/showcase/flatten-props'
import { isUntouched } from '@components/showcase/untouched'
import { catalogGroups } from '@components/showcase/catalog'
import { SHOWCASE_PREVIEWS } from '@components/showcase/previews'
import { staticMarkup } from '@components/showcase/static-markup'
import type { ShowcaseEntry } from '@components/showcase/types'

const entry = (slug: string, owner = 'shared'): ShowcaseEntry => ({
  slug,
  title: slug,
  owner,
  summary: '',
  fixture: {},
  controls: [],
})

describe('neighbours', () => {
  const list = [entry('a'), entry('b'), entry('c')]

  it('gives the previous and next entries in registry order', () => {
    const result = neighbours(list, 'b')
    expect([result.previous.slug, result.next.slug]).toEqual(['a', 'c'])
  })

  it('wraps around both ends', () => {
    expect(neighbours(list, 'a').previous.slug).toBe('c')
    expect(neighbours(list, 'c').next.slug).toBe('a')
  })
})

describe('ownerOf', () => {
  it('names a known owner and capitalizes an unknown one', () => {
    expect(ownerOf('party')).toMatchObject({ label: 'Party', kanji: '同時' })
    expect(ownerOf('labs')).toMatchObject({ label: 'Labs' })
  })
})

describe('catalogGroups', () => {
  const entries = [
    entry('button'),
    entry('unlisted'),
    entry('music-thing', 'music'),
  ]

  it('shows the drawn cards and keeps the rest for the filter', () => {
    const [shared] = catalogGroups(entries, undefined)
    expect(
      shared?.cards.map(({ entry, extra }) => [entry.slug, extra])
    ).toEqual([
      ['button', false],
      ['unlisted', true],
    ])
    expect(shared?.hasMore).toBe(true)
  })

  it('shows every card of a group nothing was drawn for', () => {
    const music = catalogGroups(entries, undefined).at(-1)
    expect(music?.cards.map((card) => card.extra)).toEqual([false])
    expect(music?.hasMore).toBe(false)
  })

  it('shows every card of the chosen owner only', () => {
    const groups = catalogGroups(entries, 'shared')
    expect(groups.map((group) => group.id)).toEqual(['shared'])
    expect(groups[0]?.cards.every((card) => !card.extra)).toBe(true)
  })

  it('ignores an unknown owner', () => {
    expect(catalogGroups(entries, 'nope')).toHaveLength(2)
  })
})

describe('flattenProps', () => {
  it('lists nested objects by dot path with their types', () => {
    expect(
      flattenProps({ anime: { malId: 1, title: 'A' }, tags: ['x'], on: true })
    ).toEqual([
      { name: 'anime.malId', type: 'number', value: '1' },
      { name: 'anime.title', type: 'string', value: 'A' },
      { name: 'tags', type: 'array', value: '["x"]' },
      { name: 'on', type: 'boolean', value: 'true' },
    ])
  })

  it('describes empty and unprintable values', () => {
    expect(flattenProps({ a: null, b: undefined })).toEqual([
      { name: 'a', type: 'null', value: 'null' },
      { name: 'b', type: 'undefined', value: '' },
    ])
  })
})

describe('staticMarkup', () => {
  it('keeps islands from hydrating and titles from being page headings', () => {
    expect(
      staticMarkup(
        '<astro-island client="load"><h1 class="a">T</h1></astro-island>'
      )
    ).toBe('<div client="load"><div class="a">T</div></div>')
  })
})

describe('staticMarkup hooks', () => {
  it('drops the attributes scripts and the shell look for', () => {
    expect(
      staticMarkup(
        '<section data-mini-player="true" data-player-dock data-card-part="score" data-queue-add="anime" data-theme-play="/a">x</section>'
      )
    ).toBe('<section data-card-part="score">x</section>')
  })
})

describe('SHOWCASE_PREVIEWS', () => {
  const root = fileURLToPath(new URL('../../../..', import.meta.url))
  const files = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((item) => {
      const full = join(dir, item.name)
      if (item.isDirectory()) return files(full)
      return full.includes('showcase') && full.endsWith('.ts') ? [full] : []
    })

  it('only names registered entries', () => {
    const source = [
      ...files(join(root, 'shared/components/showcase')),
      ...files(join(root, 'domains')),
    ]
      .filter((file) => !file.endsWith('previews.ts'))
      .map((file) => readFileSync(file, 'utf8'))
      .join('\n')
    const unknown = Object.keys(SHOWCASE_PREVIEWS).filter(
      (slug) => !source.includes(`'${slug}'`)
    )
    expect(unknown).toEqual([])
  })
})

describe('propText', () => {
  const props = { anime: { score: 9.1, tags: ['a'] }, open: false }

  it('writes the current value of a control as its field shows it', () => {
    expect(propText(props, 'anime.score')).toBe('9.1')
    expect(propText(props, 'anime.tags')).toBe('["a"]')
    expect(propText(props, 'open')).toBe('false')
  })

  it('is empty for a missing prop', () => {
    expect(propText(props, 'anime.title')).toBe('')
    expect(propText(props, 'nope.deep')).toBe('')
  })
})

describe('isUntouched', () => {
  it('spots a field still showing the loaded value', () => {
    expect(isUntouched({ value: 'a', defaultValue: 'a' })).toBe(true)
    expect(isUntouched({ value: 'b', defaultValue: 'a' })).toBe(false)
    expect(
      isUntouched({ type: 'checkbox', checked: true, defaultChecked: false })
    ).toBe(false)
    expect(
      isUntouched({
        options: [
          { selected: false, defaultSelected: true },
          { selected: true, defaultSelected: false },
        ],
      })
    ).toBe(false)
    expect(isUntouched({ type: 'hidden', value: 'x' })).toBe(false)
  })
})
