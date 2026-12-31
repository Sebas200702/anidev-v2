/** Text a person changed is not checked; what was said of the old text goes. */
import { describe, expect, it } from 'vitest'
import { markEdited } from '@news/utils/edited'

const stored = {
  title: 'Frieren returns',
  standfirst: 'A new season.',
  body: [
    { type: 'paragraph' as const, text: 'It premieres in May. Ann directs.' },
  ],
}
const next = {
  ...stored,
  body: [
    { type: 'paragraph' as const, text: 'It premieres in June. Ann directs.' },
  ],
}
const doubts = [
  { code: 'unsupported' as const, quote: 'It premieres in May.' },
  { code: 'reading' as const, quote: 'Ann directs.' },
  { code: 'type' as const },
  { code: 'checked' as const },
]
const flags = [
  { kind: 'date' as const, text: 'May', block: 0 },
  { kind: 'name' as const, text: 'Ann', block: 0 },
  { kind: 'no-fact' as const, text: '', block: 0 },
]

describe('markEdited', () => {
  const marked = markEdited(stored, next, { doubts, checkFlags: flags })

  it('marks the changed sentence as not checked', () => {
    expect(marked.doubts).toContainEqual({
      code: 'unsupported',
      kind: 'unchecked',
      quote: 'It premieres in June.',
    })
  })

  it('keeps the verdict of an untouched sentence and drops the replaced', () => {
    const quotes = marked.doubts.map(({ quote }) => quote)
    expect(quotes).toContain('Ann directs.')
    expect(quotes).not.toContain('It premieres in May.')
    expect(marked.doubts).toContainEqual({ code: 'type' })
    expect(marked.doubts).not.toContainEqual({ code: 'checked' })
    expect(marked.checkFlags).toEqual([flags[1]])
  })

  it('marks a changed headline and summary', () => {
    const head = { ...stored, title: 'Frieren is back', standfirst: 'Soon.' }
    const quotes = markEdited(stored, head, { doubts: [], checkFlags: [] })
    expect(quotes.doubts.map(({ quote }) => quote)).toEqual([
      'Frieren is back',
      'Soon.',
    ])
  })

  it('changes nothing when the text stays', () => {
    const same = markEdited(stored, stored, { doubts, checkFlags: flags })
    expect(same).toEqual({ doubts, checkFlags: flags })
  })

  it.each(['source-conflict', 'fact-id', 'no-fact'])(
    'keeps what %s says of words the article never had',
    (kind) => {
      const quote = 'Sources disagree on the date: May or June.'
      const head = { ...stored, title: 'Frieren is back' }
      const result = markEdited(stored, head, {
        doubts: [{ code: 'flag', kind, quote }],
        checkFlags: [{ kind: kind as 'no-fact', text: quote, block: 0 }],
      })
      expect(result.doubts).toContainEqual({ code: 'flag', kind, quote })
      expect(result.checkFlags).toHaveLength(1)
    }
  )
})

describe('the doubt of a missing summary', () => {
  const blank = { ...stored, standfirst: '' }
  const empty = [{ code: 'empty' as const }, { code: 'type' as const }]
  const codesOf = (to: typeof stored) =>
    markEdited(blank, to, { doubts: empty, checkFlags: [] }).doubts.map(
      ({ code }) => code
    )

  it('goes once a person writes one', () => {
    expect(codesOf(stored)).toEqual(['type', 'unsupported'])
  })

  it('stays while there is none', () => {
    expect(codesOf({ ...next, standfirst: ' ' })).toContain('empty')
    expect(codesOf({ ...stored, title: ' ' })).toContain('empty')
  })
})
