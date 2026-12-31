/** A line lost only to its form has one reading: it is read. */
import { describe, expect, it } from 'vitest'
import { parseClaimLine, parseReading } from '@ai/agents/news-author/claim-line'

const QUOTE = 'The Bar perform the ending theme "Night Bus" on Friday'
const FIELDS = 'new|ending_song|Night Bus|about=Foo;artist=The Bar'
const GOOD = `${FIELDS}|S1P2|"${QUOTE}"`
const PLAIN = QUOTE.replaceAll('"', '')
const JSON_LINE = JSON.stringify({
  novelty: 'new',
  kind: 'ending_song',
  value: 'Night Bus',
  about: 'Foo',
  artist: 'The Bar',
  place: 'S1P2',
  quote: QUOTE,
})

describe('a claim line in another form', () => {
  it.each([
    [
      'inner quotes escaped',
      `${FIELDS}|S1P2|"${QUOTE.replaceAll('"', '\\"')}"`,
    ],
    ['every quote escaped', `${FIELDS}|S1P2|\\"${QUOTE}\\"`],
    ['curly quotes', `${FIELDS}|S1P2|“${QUOTE}”`],
    ['single quotes', `${FIELDS}|S1P2|'${QUOTE}'`],
    ['curly single quotes', `${FIELDS}|S1P2|‘${QUOTE}’`],
    ['no quotes', `${FIELDS}|S1P2|${QUOTE}`],
    ['a bullet', `- ${GOOD}`],
    ['a star', `* ${GOOD}`],
    ['a number', `1. ${GOOD}`],
    ['a number in brackets', `(1) ${GOOD}`],
    ['spaces', `  ${GOOD.replaceAll('|', ' | ')}  `],
    ['a trailing period', `${GOOD}.`],
    ['a trailing comma', `${GOOD},`],
    ['a parted place', GOOD.replace('S1P2', 'S1 P2')],
    ['a place in brackets', GOOD.replace('S1P2', '[S1P2]')],
    ['a small place', GOOD.replace('S1P2', 's1p2')],
    ['the quote before the place', `${FIELDS}|"${QUOTE}"|S1P2`],
    ['the place beside its quote', `${FIELDS}|S1P2 "${QUOTE}"`],
    ['a bold line', `**${GOOD}**`],
    ['a bold first word', GOOD.replace('new|', '**new**|')],
    ['code marks', `\`${GOOD}\``],
    ['a table row', `| ${GOOD} |`],
    ['a capital', GOOD.replace('new|e', 'New|E')],
    ['the form of JSON', JSON_LINE],
    ['the form of JSON and a comma', `${JSON_LINE},`],
  ])('is read with %s', (_, line) => {
    expect(parseClaimLine(line)).toEqual(parseClaimLine(GOOD))
  })

  it('needs no source when there is one', () => {
    const line = GOOD.replace('S1P2', 'P2')
    expect(parseReading([line], [3]).main).toMatchObject({
      source: 3,
      paragraph: 2,
    })
    expect(parseReading([line], [1, 2]).main).toBeNull()
    expect(parseReading([line]).main).toBeNull()
  })

  it.each([
    ['two places', GOOD.replace('S1P2', 'S1P2|S1P3').replaceAll('"', "'")],
    ['a range of places', GOOD.replace('S1P2', 'S1P2-P3')],
    ['no place', `${FIELDS}|"${QUOTE}"`],
    ['no quote', `${FIELDS}|S1P2|`],
    ['an open curly quote', `${FIELDS}|S1P2|“${PLAIN}`],
    ['empty curly quotes', `${FIELDS}|S1P2|“”`],
    ['an extra after a bare quote', `${FIELDS}|S1P2|${PLAIN};region=Japan`],
    ['a field after a bare quote', `${FIELDS}|S1P2|${PLAIN}|S1P3`],
    ['a field short', `- new|cast|Emi Oka|S1P2|“Emi Oka joins”`],
    ['another first word', `- maybe${GOOD.slice(3)}`],
    ['a link as its value', `- ${GOOD.replace('Night Bus|', '[Bus](x)|')}`],
    ['a long quote', `- ${FIELDS}|S1P2|“${'word '.repeat(40)}”`],
    ['JSON of other keys', JSON_LINE.replace('"place"', '"where"')],
    ['JSON with a mark in a value', JSON_LINE.replace('Foo', 'Foo|S1P3')],
    ['JSON that is cut', JSON_LINE.slice(0, -3)],
    ['prose', `The new ending song is Night Bus, see S1P2: "${QUOTE}"`],
  ])('is still dropped with %s', (_, line) => {
    expect(parseClaimLine(line)).toBeNull()
  })
})

describe('the lines a reading drops', () => {
  it('are counted by reason, and hold no text', () => {
    const { main, claims, dropped } = parseReading([
      'nonsense',
      GOOD,
      GOOD.replace('ending_song', 'publish'),
      GOOD.replace('S1P2', 'P2'),
      `${FIELDS}|S1P2|`,
      GOOD.replace('The Bar|', 'www.a.test|'),
      GOOD.replace('Night Bus|', '<b>|'),
      GOOD.replace('Night Bus|', '<i>|'),
    ])
    expect(main).toBeNull()
    expect(claims).toHaveLength(1)
    expect(dropped).toEqual({
      fields: 1,
      kind: 1,
      place: 1,
      quote: 1,
      extras: 1,
      value: 2,
    })
  })

  it('are none in a good answer', () => {
    expect(parseReading([GOOD]).dropped).toEqual({})
  })
})
