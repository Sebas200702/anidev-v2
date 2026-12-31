/** The ways real models write a claim line, beside the one asked for. */
import { describe, expect, it } from 'vitest'
import {
  CLAIM_KINDS,
  parseClaimLine,
  parseReading,
} from '@ai/agents/news-author/claim-line'
import { RUN_A, RUN_B } from '@ai/__tests__/fixtures/new-episode-page'

const GOOD =
  'new|ending_song|Night Bus|about=Foo;artist=The Bar|S1P2|"The Bar perform the ending theme Night Bus"'
const AS_EXTRAS = GOOD.replace('|S1P2|', ';place=S1P2;quote=')

describe('claim lines of real answers', () => {
  it('reads a kind written with an underscore', () => {
    expect(parseReading(RUN_A).main).toEqual({
      novelty: 'new',
      kind: 'new-episode',
      value: 'Yoimonogatari: Mayoi Snail',
      extras: { about: 'Monogatari Off & Monster Season' },
      source: 1,
      paragraph: 2,
      quote:
        'Aniplex announced on Thursday that the MONOGATARI Series: OFF & MONSTER Season anime will get another new episode titled "Yoimonogatari: Mayoi Snail."',
    })
  })

  it('reads a place and a quote given as extras', () => {
    const { main, claims } = parseReading(RUN_B)

    expect(main).toMatchObject({
      kind: 'new-episode',
      extras: { about: 'Monogatari Off & Monster Season' },
      paragraph: 2,
      quote: 'will get another new episode titled "Yoimonogatari: Mayoi Snail"',
    })
    // Of an extra given twice the last one counts.
    expect(claims[1]).toMatchObject({
      value: 'Akio Watanabe',
      extras: { role: 'chief animation director' },
      paragraph: 4,
    })
  })

  it.each(CLAIM_KINDS)('takes %s with either mark', (kind) => {
    for (const written of [
      kind.replaceAll('_', '-'),
      kind.replaceAll('-', '_'),
    ]) {
      const line = GOOD.replace('ending_song', written)
      expect(parseClaimLine(line)?.kind).toBe(kind)
    }
  })

  it.each([
    ['both as extras', AS_EXTRAS],
    ['parted by the field mark', GOOD.replace('|S1P2|', '|place=S1P2|quote=')],
    ['only the place', GOOD.replace('|S1P2|', ';place=S1P2|')],
    ['only the quote', GOOD.replace('|"', '|quote="')],
    [
      'an extra after the quote',
      `${AS_EXTRAS.replace(';artist=The Bar', '')};artist=The Bar`,
    ],
  ])('reads the same claim with %s', (_, line) => {
    expect(parseClaimLine(line)).toEqual(parseClaimLine(GOOD))
  })

  it.each([GOOD, AS_EXTRAS])('never splits a quote: %s', (line) => {
    const quote = 'Bus; role=x | S1P9 = place=S1P8'
    const marked = line.replace(/"[^"]*"$/, `"${quote}"`)
    expect(parseClaimLine(marked)).toMatchObject({
      quote,
      paragraph: 2,
      extras: { about: 'Foo', artist: 'The Bar' },
    })
  })

  it.each([
    ['no place', AS_EXTRAS.replace('place=S1P2;', '')],
    ['a bad place', AS_EXTRAS.replace('S1P2', 'P2')],
    ['two places', AS_EXTRAS.replace('place=', 'place=S1P3;place=')],
    ['a place with no key', AS_EXTRAS.replace('place=', '')],
    ['no quote', AS_EXTRAS.replace(/;quote=.*/, '')],
    ['an open quote', AS_EXTRAS.replace(/"([^"]*)$/, '$1')],
    ['an empty quote', AS_EXTRAS.replace(/"[^"]*"/, '""')],
    ['a long quote', AS_EXTRAS.replace('Bus"', `${'word '.repeat(40)}"`)],
    ['a URL', AS_EXTRAS.replace('The Bar;', 'www.a.test;')],
    ['a long value', AS_EXTRAS.replace('Night Bus|', `${'a'.repeat(200)}|`)],
    ['an unknown kind', AS_EXTRAS.replace('ending_song', 'ending song')],
  ])('still drops a line with %s', (_, line) => {
    expect(parseClaimLine(line)).toBeNull()
  })
})
