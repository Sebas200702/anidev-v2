import { describe, expect, it } from 'vitest'
import { guessedPronouns } from '@news/services/composer/pronouns'
import { settleFlags } from '@news/services/composer/settle'
import type { NewsCheckFlag, NewsDraft } from '@news/types'
import { piecesOf } from '@news/utils/prune-draft/pieces'

const draft = (text: string, checkFlags: NewsCheckFlag[] = []): NewsDraft => ({
  title: 'Foo gets a date',
  standfirst: '',
  body: [{ type: 'paragraph', text }],
  composedBy: 'model',
  modelName: 'a/b',
  checkFlags,
})
const page = 'Foo, from Pierrot Films, airs on January 7, 2027. Emi Oka joins.'
const settle = (text: string, flags: [NewsCheckFlag['kind'], string][]) =>
  settleFlags(
    draft(
      text,
      flags.map(([kind, found]) => ({ kind, text: found, block: 0 }))
    ),
    { paragraphs: [page], pages: [page], titles: ['Foo'] },
    { sourceNames: [] }
  ).map((flag) => flag.text)

describe('what the page settles', () => {
  const left = (kind: NewsCheckFlag['kind'], text: string, pages: string[]) =>
    settleFlags(
      draft('Five more voices are here.', [{ kind, text, block: null }]),
      { paragraphs: pages, pages, titles: ['Foo'] },
      { sourceNames: [] }
    ).length
  const conflict =
    'The date differs: January 8 (news) vs December 27, 2026 (our catalog)'

  it('is no conflict when streaming starts before television', () => {
    const both =
      'Foo began streaming on December 27, 2026. It will air from January 8.'
    expect(left('source-conflict', conflict, [both])).toBe(0)
  })

  it('stays one when the page gives our date to something else', () => {
    const other = 'The book came out on December 27, 2026. It airs January 8.'
    expect(left('source-conflict', conflict, [other])).toBe(1)
  })

  it('counts who a page credits one by one', () => {
    const cast = ['Emi Oka plays Vera.', 'Ann Lee plays Mio.']
    expect(left('number', 'two', ['Foo adds voices', ...cast])).toBe(0)
    expect(left('number', 'three', ['Foo adds voices', ...cast])).toBe(1)
  })
})

describe('settleFlags', () => {
  it('drops what the cited paragraph, a title or plain words give', () => {
    expect(
      settle('x', [
        ['name', 'Pierrot Films'],
        ['name', "Emi Oka's"],
        ['name', 'Foo'],
        ['name', 'English'],
        ['date', 'January 7, 2027'],
        ['number', '2027'],
        ['phrase', 'will debut'],
      ])
    ).toEqual([])
  })

  it('keeps what nobody gives, once, without its pieces', () => {
    expect(
      settle('x', [
        ['name', 'Ren Ito'],
        ['name', 'Ren Ito'],
        ['date', 'May 2, 2026'],
        ['number', '2026'],
        ['date', 'May'],
      ])
    ).toEqual(['Ren Ito', 'May 2, 2026'])
  })

  it('drops a name or date any page paragraph gives, cited or not', () => {
    const flags = [
      { kind: 'name' as const, text: 'Qiqihar', block: 0 },
      { kind: 'date' as const, text: 'April 1946', block: 0 },
      { kind: 'date' as const, text: 'April 2027', block: 0 },
    ]
    const other = 'He was born in April 1946 in Qiqihar.'
    const open = settleFlags(
      draft('x', flags),
      { paragraphs: [page], pages: [page, other], titles: [] },
      { sourceNames: [] }
    )

    expect(open.map((flag) => flag.text)).toEqual(['April 2027'])
  })

  it('keeps old cast only where the text tells it as new', () => {
    expect(settle('The cast has Ken Abe.', [['known', 'Ken Abe']])).toEqual([])
    const back = 'The announced cast has Ken Abe returning.'
    expect(settle(back, [['known', 'Ken Abe']])).toEqual([])
    expect(settle('Ken Abe joins the cast.', [['known', 'Ken Abe']])).toEqual([
      'Ken Abe',
    ])
  })
})

describe('guessedPronouns', () => {
  const flags = (text: string, pages: string[]) =>
    guessedPronouns(draft(text), pages).map((flag) => flag.text)

  it('flags a pronoun no page uses for the person', () => {
    const text = 'Emi Oka reprises his role.'
    expect(flags(text, ['Emi Oka returns.'])).toEqual(['his'])
    expect(flags(text, ['Emi Oka returns to his role.'])).toEqual([])
  })
})

describe('a time of day with its zone', () => {
  it('stays one sentence', () => {
    expect(piecesOf(['It airs at 11:56 p.m. JST. Then more.'])).toEqual([
      'It airs at 11:56 p.m. JST.',
      'Then more.',
    ])
  })
})
