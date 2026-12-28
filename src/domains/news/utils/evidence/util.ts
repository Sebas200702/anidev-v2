/**
 * The record of a reading: verdicts, and places as page address and paragraph
 * number. Never a word of a page, nor of a model. Pure.
 *
 * @module domains/news/utils/evidence/util
 */
import { createHash } from 'node:crypto'
import type { SourcePage } from '@ai/tools'
import { piecesIn, type Texts } from '@news/utils/edited'
import type { Evidence, Heard, SeenPage } from './types'

const sha = (text: string) => createHash('sha256').update(text).digest('hex')

/** The first paragraph is the feed's headline, not the page's text. */
export const pageHash = (paragraphs: readonly string[]) =>
  sha(paragraphs.slice(1).join('\n'))

interface Read {
  seen: readonly SeenPage[]
  /** The pages as the readers got them, without repeated paragraphs. */
  asked: readonly SourcePage[]
  draft: Texts
  heard: readonly Heard[]
}

/** `S1P2` as the readers counted, to the paragraph of the page as read. */
const placeOf = ({ seen, asked }: Read, id: string) => {
  const [, page, at] = /^S(\d+)P(\d+)$/.exec(id) ?? []
  const own = seen.find(({ number }) => number === Number(page))
  const text = asked.find(({ number }) => number === Number(page))?.paragraphs[
    Number(at) - 1
  ]
  if (!own || text === undefined) return []
  const paragraph = own.paragraphs.indexOf(text) + 1
  return paragraph ? [{ url: own.url, paragraph }] : []
}

export const evidenceOf = (read: Read): Evidence => ({
  pages: read.seen.map(({ url, readAt, hash }) => ({ url, readAt, hash })),
  sentences: [...new Set(piecesIn(read.draft))].flatMap((sentence) => {
    const readers = read.heard.flatMap(({ model, answers }) => {
      const answer = answers.get(sentence)
      if (!answer) return []
      const places = answer.places.flatMap((id) => placeOf(read, id))
      return [{ model, answer: answer.verdict, places }]
    })
    const hash = sha(sentence).slice(0, 16)
    return readers.length ? [{ hash, readers }] : []
  }),
})
