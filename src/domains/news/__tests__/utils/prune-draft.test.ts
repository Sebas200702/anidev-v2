/** What falls from a doubtful draft, and when it is held instead. */
import { piecesOf } from '@news/utils/prune-draft/pieces'
import { describe, expect, it } from 'vitest'
import { pruneDraft } from '@news/utils/prune-draft'
import type { NewsBlock, NewsCheckFlag, NewsDraft } from '@news/types'

const paragraph = (text: string): NewsBlock => ({ type: 'paragraph', text })
const heading = (text: string): NewsBlock => ({ type: 'heading', text })
const art: NewsBlock = { type: 'artwork', place: 'opening', mediaId: 1 }
const draft = (
  body: NewsBlock[],
  over: Partial<NewsDraft> = {}
): NewsDraft => ({
  title: 'Emi Oka joins Foo',
  standfirst: 'Emi Oka is in.',
  body,
  composedBy: 'model',
  modelName: 'a/b',
  checkFlags: [],
  ...over,
})
const options = {
  terms: ['Emi Oka'],
  names: ['Foo'],
  headline: 'Template headline',
}
const main = 'Emi Oka joins the cast.'
const body = [
  paragraph(`${main} The show is a comedy. It airs weekly.`),
  paragraph('Bad one here. It leans on it. The studio is Bar.'),
  paragraph('One more. And another. The last one. Yet more.'),
  art,
]
const flag = (text: string, block: NewsCheckFlag['block']): NewsCheckFlag => ({
  kind: 'name',
  text,
  block,
})
const prune = (written: NewsDraft, wrong: string[] = []) =>
  pruneDraft(written, wrong, options)
const kept = (written: NewsDraft, wrong: string[] = []) => {
  const result = prune(written, wrong)
  if ('held' in result) throw new Error(result.held)
  return result.draft
}

describe('pruneDraft', () => {
  it('removes a sentence and the one that leans on it', () => {
    const { body: after } = kept(draft(body), ['Bad one here.'])
    expect(after[1]).toEqual(paragraph('The studio is Bar.'))
    expect(after.at(-1)).toEqual(art)
  })

  it('removes the flags of what fell, and keeps and moves the others', () => {
    const flags: NewsCheckFlag[] = [
      flag('Bad', 0),
      { kind: 'source-conflict', text: 'two days', block: null },
      { kind: 'no-fact', text: '', block: 2 },
    ]
    const written = draft(
      [paragraph('Bad one.'), ...body.slice(0, 1), ...body.slice(2)],
      { checkFlags: flags }
    )
    expect(kept(written).checkFlags).toEqual([
      flags[1],
      { ...flags[2], block: 1 },
    ])
  })

  it('leaves no empty paragraph and no heading without text', () => {
    const written = draft([
      ...body.slice(0, 2),
      heading('More'),
      paragraph('Bad one.'),
      art,
    ])
    const after = kept(written, ['Bad one.']).body
    expect(after.map(({ type }) => type)).toEqual([
      'paragraph',
      'paragraph',
      'artwork',
    ])
  })

  it('empties a doubtful standfirst', () => {
    const written = draft(body, { checkFlags: [flag('Emi', 'standfirst')] })
    expect(kept(written)).toMatchObject({ standfirst: '', checkFlags: [] })
  })

  it('takes the template headline for a doubtful one', () => {
    const written = draft(body, { checkFlags: [flag('Emi', 'headline')] })
    expect(kept(written).title).toBe('Template headline')
  })

  it.each([
    ['no template headline passes', { headline: null }],
    ['the template says the same', { headline: 'Emi Oka joins Foo' }],
  ])('holds a doubtful headline when %s', (_, over) => {
    const written = draft(body)
    const result = pruneDraft(written, [written.title], {
      ...options,
      ...over,
    })
    expect(result).toEqual({ held: 'headline' })
  })

  it('holds when the sentence of the main claim falls', () => {
    expect(prune(draft(body), [main])).toEqual({ held: 'main' })
  })

  it('holds when the lead of an event story falls', () => {
    const written = draft(body)
    const result = pruneDraft(written, [main], {
      ...options,
      terms: ['Foo'],
      names: [],
    })
    expect(result).toEqual({ held: 'main' })
  })

  it('holds when more than a third of the body falls', () => {
    const wrong = ['One more.', 'And another.', 'The last one.', 'Yet more.']
    expect(prune(draft(body), wrong)).toEqual({ held: 'too-much' })
  })

  it('holds when fewer than two sentences stay', () => {
    const written = draft([paragraph(`${main} Bad one.`)])
    expect(prune(written, ['Bad one.'])).toEqual({ held: 'too-short' })
  })

  it('cuts no sentence at an abbreviation, and all until a name', () => {
    const text = `${main} Dr. Abe is bad. He left. Foo is good. Fine. Yet more.`
    const after = kept(draft([paragraph(text)]), ['Abe is bad.']).body
    expect(after).toEqual([paragraph(`${main} Foo is good. Fine. Yet more.`)])
  })

  it('changes nothing of a clean draft', () => {
    const written = draft(body)
    expect(kept(written)).toEqual(written)
  })
})

describe('piecesOf', () => {
  it('never cuts a name at its initials', () => {
    const text = 'Zed makes it at J.C. Staff. It airs.'
    expect(piecesOf([text])).toEqual([
      'Zed makes it at J.C. Staff.',
      'It airs.',
    ])
  })
})
