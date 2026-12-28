/** What is kept of a reading: verdicts and places, never words of a page. */
import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { evidenceOf, pageHash } from '@news/utils/evidence'

const pages = [
  { number: 1, paragraphs: ['Headline', 'Shared secret.', 'Ann directs.'] },
  { number: 2, paragraphs: ['Other', 'Shared secret.', 'Only here.'] },
].map((page) => ({ ...page, outlet: 'o', sourceName: 'O', date: '' }))
/** As the readers got them: a shared paragraph goes once. */
const asked = [pages[0], { ...pages[1], paragraphs: ['Other', 'Only here.'] }]
const seen = pages.map(({ number, paragraphs }) => ({
  number,
  paragraphs,
  url: `https://example.test/${number}`,
  readAt: '2026-12-28T00:00:00.000Z',
  hash: pageHash(paragraphs),
}))
const draft = {
  title: 'Ann directs',
  standfirst: '',
  body: [{ type: 'paragraph' as const, text: 'Only here it is.' }],
}
const heard = [
  {
    model: 'groq/a',
    answers: new Map([
      [
        'Only here it is.',
        {
          verdict: 'supported' as const,
          places: ['S2P2', 'C1'],
          missing: 'model prose',
        },
      ],
    ]),
  },
  {
    model: 'mistral/b',
    answers: new Map([
      [
        'Only here it is.',
        { verdict: 'unclear' as const, places: ['S1P3'], missing: '' },
      ],
    ]),
  },
]

describe('evidenceOf', () => {
  const evidence = evidenceOf({ seen, asked, draft, heard })
  const text = JSON.stringify(evidence)

  it('keeps each page by url, time and hash', () => {
    expect(evidence.pages).toEqual(
      seen.map(({ url, readAt, hash }) => ({ url, readAt, hash }))
    )
  })

  it('keeps each reader, its answer and the places by url and number', () => {
    const hash = createHash('sha256').update('Only here it is.').digest('hex')
    expect(evidence.sentences).toEqual([
      {
        hash: hash.slice(0, 16),
        readers: [
          {
            model: 'groq/a',
            answer: 'supported',
            places: [{ url: 'https://example.test/2', paragraph: 3 }],
          },
          {
            model: 'mistral/b',
            answer: 'unclear',
            places: [{ url: 'https://example.test/1', paragraph: 3 }],
          },
        ],
      },
    ])
  })

  it('holds no text of a page or of a model', () => {
    for (const words of ['Shared', 'Only here', 'model prose', 'Headline']) {
      expect(text).not.toContain(words)
    }
  })

  it('hashes a page apart from its headline', () => {
    expect(pageHash(['A', 'x'])).toBe(pageHash(['B', 'x']))
    expect(pageHash(['A', 'x'])).not.toBe(pageHash(['A', 'y']))
  })
})
