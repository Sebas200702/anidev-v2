import { describe, expect, it } from 'vitest'
import {
  DAILY_AUTO_LIMIT,
  doubtLabel,
  newsDoubts,
} from '@news/utils/news-doubts'

const clean: Parameters<typeof newsDoubts>[0] = {
  draft: {
    title: 'Frieren returns',
    standfirst: 'A short summary.',
    body: [
      { type: 'paragraph', text: 'It returns in January.' },
      { type: 'artwork', place: 'opening', mediaId: 4 },
    ],
    composedBy: 'model',
    checkFlags: [],
  },
  type: 'announcement',
  language: 'en',
  hasSureMain: true,
  isAdult: false,
  main: { isConfirmed: true, why: '', terms: [] },
  reading: { status: 'read', findings: [] },
  isStillShown: true,
  hasFailed: false,
  isAutoOn: true,
  publishedToday: 0,
}
const codes = (over: Partial<typeof clean>) =>
  newsDoubts({ ...clean, ...over }).map((doubt) => doubt.code)

describe('newsDoubts', () => {
  it('finds none in a clean article', () => {
    expect(newsDoubts(clean)).toEqual([])
  })

  it.each([
    ['template', { draft: { ...clean.draft, composedBy: 'template' } }],
    ['empty', { draft: { ...clean.draft, standfirst: ' ' } }],
    ['type', { type: 'obituary' }],
    ['type', { type: 'interview' }],
    ['type', { type: 'industry' }],
    ['type', { type: 'other' }],
    ['no-entry', { hasSureMain: false }],
    ['adult', { isAdult: true }],
    ['language', { language: 'es' }],
    ['no-artwork', { draft: { ...clean.draft, body: [clean.draft.body[0]] } }],
    ['no-reading', { reading: { status: 'failed' } }],
    ['sources-changed', { isStillShown: false }],
    ['error', { hasFailed: true }],
    ['auto-off', { isAutoOn: false }],
    ['daily-limit', { publishedToday: DAILY_AUTO_LIMIT }],
  ] as const)('holds for %s', (code, over) => {
    expect(codes(over as never)).toEqual([code])
  })

  it('holds a claim nobody confirms, on the sentence that tells it', () => {
    const main = {
      isConfirmed: false,
      why: 'Only A says it: x',
      terms: ['Ryo Oki', 'January'],
    }

    expect(newsDoubts({ ...clean, main })).toEqual([
      {
        code: 'unconfirmed',
        quote: 'It returns in January.',
        detail: 'Only A says it: x',
      },
    ])
  })

  it('still names a doubt stored before', () => {
    expect(doubtLabel({ code: 'headline', kind: 'date' })).toBe(
      'A date only a source headline gives. Check it'
    )
  })

  it('holds a death whatever type the story has', () => {
    expect(codes({ events: ['death'] })).toEqual(['type'])
  })

  it.each([
    'Watch at https://example.com/x',
    'See www.example.org today',
    'Details on example.co.jp now',
    'Write to news@example.com',
    'Follow @frieren_pr for more',
    'The account (@StudioX) posted it',
  ])('holds for a contact in "%s"', (text) => {
    const body = [{ type: 'paragraph' as const, text }, clean.draft.body[1]]

    expect(codes({ draft: { ...clean.draft, body } })).toEqual(['contact'])
    expect(codes({ draft: { ...clean.draft, standfirst: text } })).toEqual([
      'contact',
    ])
  })

  it.each(['Dr.Stone returns', 'The iDOLM@STER returns', 'Re:Zero is back.'])(
    'takes "%s" as plain text',
    (title) => {
      expect(codes({ draft: { ...clean.draft, title } })).toEqual([])
    }
  )

  it('holds for every check flag, source conflicts included', () => {
    const checkFlags = [
      { kind: 'source-conflict' as const, text: 'premiere', block: null },
      { kind: 'no-fact' as const, text: '', block: 0 },
    ]

    expect(
      newsDoubts({ ...clean, draft: { ...clean.draft, checkFlags } })
    ).toEqual([
      { code: 'flag', kind: 'source-conflict', quote: 'premiere' },
      { code: 'flag', kind: 'no-fact' },
    ])
  })

  it('quotes what the second reading doubts', () => {
    const findings = [
      { kind: 'date' as const, quote: 'It returns in January.', reason: 'R' },
    ]

    expect(
      newsDoubts({ ...clean, reading: { status: 'read', findings } })
    ).toEqual([
      {
        code: 'reading',
        kind: 'date',
        quote: 'It returns in January.',
        detail: 'R',
      },
    ])
  })

  it('caps automatic publications at 10 a day', () => {
    expect(DAILY_AUTO_LIMIT).toBe(10)
    expect(codes({ publishedToday: 9 })).toEqual([])
  })
})
