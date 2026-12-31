/**
 * The stretches of a page one sentence may be said by: a line, or one or two
 * sentences in a row.
 *
 * @module domains/news/utils/source-claims/stands-page
 */
import { piecesOf } from '@news/utils/prune-draft/pieces'

const OPEN_LINE = /[^.!?"”'’)\]]$/

export interface Window {
  text: string
  /** Of a list: what its heading line says, each line says too. */
  heading: string
}

const sentencesIn = (text: string): Window[] =>
  piecesOf([text]).flatMap((piece, i, pieces) => {
    const next = pieces[i + 1]
    const pair = next ? [{ text: `${piece} ${next}`, heading: '' }] : []
    return [{ text: piece, heading: '' }, ...pair]
  })

export const windowsOf = (paragraphs: readonly string[]): Window[] => {
  const windows: Window[] = []
  let heading = ''
  for (const [at, paragraph] of paragraphs.entries()) {
    const text = paragraph.trim()
    if (OPEN_LINE.test(text)) {
      windows.push({ text, heading })
      if (text.endsWith(':')) heading = text
      continue
    }
    heading = text.endsWith(':') ? text : ''
    windows.push(...sentencesIn(text))
    const before = paragraphs[at - 1]?.trim()
    if (before && OPEN_LINE.test(before)) {
      windows.push({ text: `${before} ${piecesOf([text])[0]}`, heading: '' })
    }
  }
  return windows
}
