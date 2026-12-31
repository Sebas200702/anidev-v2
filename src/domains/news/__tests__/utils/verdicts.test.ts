/** What the editor sees of a sentence, and what keeps it from publishing. */
import { describe, expect, it } from 'vitest'
import { verdictsOf } from '@news/services/composer/verdicts'
import type { Answer } from '@news/services/composer/reading'
import type { NewsCheckFlag, NewsDraft } from '@news/types'
import type { Fault } from '@news/utils/support'

const TRUE = 'Ann Lee directs Glass Harbor in 2027.'
const LOOSE = 'Bo Kim joins the cast as Rin.'
const FALSE = 'Cy Dee writes the music.'
const flag = (kind: NewsCheckFlag['kind'], text: string): NewsCheckFlag => ({
  kind,
  text,
  block: 0,
})
const TITLE = 'Glass Harbor Shows Its Staff'
const draft = (checkFlags: NewsCheckFlag[] = []): NewsDraft => ({
  title: TITLE,
  standfirst: '',
  body: [{ type: 'paragraph', text: `${TRUE} ${LOOSE} ${FALSE}` }],
  composedBy: 'model',
  modelName: 'a/b',
  checkFlags,
})
const open = {
  sentences: new Map<string, Fault | null>([
    [TRUE, null],
    [LOOSE, 'person'],
    [FALSE, null],
  ]),
  isHeldBy: (_: string, places: readonly string[]) => places.length > 0,
}
const answer = (verdict: Answer['verdict'], over = {}): Answer => ({
  verdict,
  places: verdict === 'supported' ? ['S1P2'] : [],
  ...(verdict === 'supported' && { alsoIn: ['S1P3'] }),
  missing: '',
  ...over,
})
const read = (over: [string, Answer][] = []) => ({
  status: 'read' as const,
  model: 'm',
  answers: new Map([
    [TITLE, answer('supported')],
    [TRUE, answer('supported')],
    [LOOSE, answer('supported')],
    [FALSE, answer('not supported', { missing: 'the music' })],
    ...over,
  ]),
})

describe('verdictsOf', () => {
  it('has no doubt of what is found, a detail of what code doubts', () => {
    const { unsupported, reading } = verdictsOf(draft(), open, read())
    expect(unsupported).toEqual([
      {
        quote: LOOSE,
        kind: 'found-person',
        detail: 'Found in source 1, paragraph 2',
      },
    ])
    expect(reading).toEqual({
      status: 'read',
      findings: [
        { kind: 'claim', quote: FALSE, reason: 'Not found: “the music”' },
      ],
    })
  })

  it('drops the word flags of what is found, and tells old news once', () => {
    const flags = [
      flag('name', 'Ann Lee'),
      flag('date', '2027'),
      flag('known', 'Bo Kim'),
      flag('known', 'Rin'),
      flag('name', 'Cy Dee'),
      flag('phrase', 'directs'),
    ]
    const seen = verdictsOf(draft(flags), open, read())
    expect(seen.checkFlags.map(({ text }) => text)).toEqual([
      'Cy Dee',
      'directs',
    ])
    expect(seen.unsupported).toHaveLength(1)
  })

  it('tells old news of a sentence code has nothing against', () => {
    const seen = verdictsOf(draft([flag('known', 'Ann Lee')]), open, read())
    expect(seen.unsupported).toContainEqual(
      expect.objectContaining({ quote: TRUE, kind: 'found-known' })
    )
  })

  it('does not take a reader that names no place, or did not answer', () => {
    const seen = verdictsOf(
      draft(),
      open,
      read([[TRUE, answer('supported', { places: [] })]])
    )
    expect(seen.unsupported).toContainEqual({ quote: TRUE, kind: 'unread' })
    const none = { status: 'read' as const, model: 'm', answers: new Map() }
    expect(verdictsOf(draft(), open, none).unsupported).toHaveLength(4)
  })

  it('tells one the reader rejects though a page seems to say it', () => {
    const { reading } = verdictsOf(
      draft(),
      { ...open, sentences: new Map() },
      read()
    )
    expect(reading).toMatchObject({ findings: [{ quote: FALSE }] })
  })

  it('says nothing of a sentence a repair took away', () => {
    const gone = 'Cy Dee published the music.'
    const rejected = answer('not supported', { missing: 'published' })
    const seen = verdictsOf(draft(), open, read([[gone, rejected]]))
    const quotes = [
      ...seen.unsupported,
      ...(seen.reading.status === 'read' ? seen.reading.findings : []),
    ].map(({ quote }) => quote)
    expect(quotes).not.toContain(gone)
  })

  it('does not accuse for a year the cited place gives', () => {
    const { reading, unsupported } = verdictsOf(
      draft(),
      { ...open, sentences: new Map(), hasNumber: () => true },
      read()
    )
    expect(reading).toMatchObject({ status: 'read', findings: [] })
    expect(unsupported).toContainEqual({ quote: FALSE, kind: 'unread' })
  })

  it('never clears for publication what one reader alone supports', () => {
    const one = answer('supported', { alsoIn: undefined })
    const { found } = verdictsOf(draft(), open, read([[TRUE, one]]))
    expect([...found]).toEqual([TITLE, LOOSE])
  })

  it('without a reading shows whatever code knows by itself', () => {
    const failed = { status: 'failed' as const }
    const sentences = new Map<string, Fault | null>([
      [TRUE, 'absent'],
      [LOOSE, 'person'],
      [FALSE, null],
    ])
    const seen = verdictsOf(draft(), { ...open, sentences }, failed)
    expect(seen).toMatchObject({
      reading: { status: 'failed' },
      unsupported: [
        { quote: TRUE, kind: 'absent' },
        { quote: LOOSE, kind: 'person' },
      ],
    })
  })

  it('tells every reason when the reader was skipped, as no note does', () => {
    const sentences = new Map<string, Fault | null>([
      [LOOSE, 'person'],
      [FALSE, null],
    ])
    const skipped = { status: 'skipped' as const }
    const seen = verdictsOf(draft(), { ...open, sentences }, skipped)
    expect(seen).toMatchObject({
      reading: skipped,
      unsupported: [{ quote: LOOSE, kind: 'person' }],
    })
  })
})
