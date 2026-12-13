import { describe, expect, it } from 'vitest'
import { parseDrillSelection } from '@people/utils/decade-selection'

const parse = (query: string) => parseDrillSelection(new URLSearchParams(query))

describe('parseDrillSelection', () => {
  it('reads a valid decade with the default page size', () => {
    expect(parse('decade=2010')).toEqual({
      kind: 'decade',
      decade: 2010,
      limit: 24,
    })
  })

  it('reads a position, and it wins over a decade', () => {
    expect(parse('decade=2010&position=Director')).toEqual({
      kind: 'position',
      position: 'Director',
      limit: 24,
    })
  })

  it('grows the limit with show, capped', () => {
    expect(parse('decade=2010&show=48')).toMatchObject({ limit: 48 })
    expect(parse('decade=2010&show=9999')).toMatchObject({ limit: 240 })
    expect(parse('decade=2010&show=3')).toMatchObject({ limit: 24 })
  })

  it.each([
    '',
    'decade=abc',
    'decade=2015',
    'decade=1800',
    'decade=2100',
    'position=',
    `position=${'x'.repeat(81)}`,
  ])('rejects %s', (query) => {
    expect(parse(query)).toBeUndefined()
  })
})
