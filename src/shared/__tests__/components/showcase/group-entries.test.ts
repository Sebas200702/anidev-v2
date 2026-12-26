import { describe, expect, it } from 'vitest'
import {
  groupControls,
  groupEntries,
  parseWidth,
  showcaseHref,
} from '@components/showcase/group-entries'
import type { ShowcaseControl, ShowcaseEntry } from '@components/showcase/types'

const entry = (slug: string, owner: string): ShowcaseEntry => ({
  slug,
  title: slug,
  owner,
  summary: '',
  fixture: {},
  controls: [],
})

describe('groupEntries', () => {
  it('orders groups by the owner constant and drops empty owners', () => {
    const groups = groupEntries([
      entry('a', 'user'),
      entry('b', 'shared'),
      entry('c', 'manga'),
    ])
    expect(groups.map((group) => group.id)).toEqual(['shared', 'manga', 'user'])
  })

  it('appends an unregistered owner instead of hiding it', () => {
    const groups = groupEntries([entry('a', 'shared'), entry('b', 'labs')])
    expect(groups.at(-1)).toMatchObject({ id: 'labs', label: 'Labs' })
    expect(groups.at(-1)?.items).toHaveLength(1)
  })
})

describe('groupControls', () => {
  const text = (name: string): ShowcaseControl => ({
    name,
    label: name,
    kind: 'text',
  })

  it('groups words, numbers and media as the board does', () => {
    const groups = groupControls([
      text('anime.imageUrl'),
      { name: 'anime.score', label: 'Score', kind: 'number' },
      text('anime.title'),
      text('anime.status'),
    ])
    expect(groups.map((group) => group.label)).toEqual([
      'Title',
      'Numbers',
      'Media',
    ])
    expect(groups[0]?.controls.map((control) => control.name)).toEqual([
      'anime.title',
      'anime.status',
    ])
  })

  it('calls the words "Props" without a title and drops empty groups', () => {
    const groups = groupControls([text('tone')])
    expect(groups.map((group) => group.label)).toEqual(['Props'])
  })
})

describe('parseWidth', () => {
  it('defaults to desktop for a missing or unknown value', () => {
    expect(parseWidth(new URLSearchParams()).id).toBe('desktop')
    expect(parseWidth(new URLSearchParams('width=huge')).id).toBe('desktop')
  })

  it('reads the last known value', () => {
    expect(parseWidth(new URLSearchParams('width=tablet')).id).toBe('tablet')
  })
})

describe('showcaseHref', () => {
  it('replaces and removes parameters while keeping the rest', () => {
    const params = new URLSearchParams('component=button&label=Hi&width=tablet')
    expect(showcaseHref(params, { width: null })).toBe(
      '/showcase?component=button&label=Hi'
    )
    expect(showcaseHref(params, { width: 'mobile' })).toBe(
      '/showcase?component=button&label=Hi&width=mobile'
    )
  })

  it('returns the bare path when nothing is left', () => {
    expect(showcaseHref(new URLSearchParams('a=1'), { a: null })).toBe(
      '/showcase'
    )
  })
})
