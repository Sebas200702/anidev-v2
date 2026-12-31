/**
 * What a person changed is not checked, and what was said of the replaced text
 * goes. What was said of an untouched sentence stays. Pure.
 *
 * @module domains/news/utils/edited/util
 */
import type { NewsBlock, NewsCheckFlag } from '@news/types'
import type { Doubt } from '@news/utils/news-doubts'
import { piecesOf } from '@news/utils/prune-draft/pieces'

export interface Texts {
  title: string
  standfirst: string
  body: NewsBlock[]
}

const blockTexts = (block: NewsBlock): string[] => {
  if (block.type === 'list') return block.items
  return block.type === 'paragraph' || block.type === 'heading'
    ? [block.text]
    : []
}

export const piecesIn = ({ title, standfirst, body }: Texts): string[] =>
  piecesOf([title, standfirst, ...body.flatMap(blockTexts)])

/** Whether every part of the words stands in a sentence that was kept. */
const holdsIn = (kept: string[], words: string) => {
  const lower = kept.map((piece) => piece.toLowerCase())
  return piecesOf([words]).every((part) =>
    lower.some((piece) => piece.includes(part.toLowerCase()))
  )
}

const isFilled = ({ title, standfirst, body }: Texts) =>
  [title, standfirst, body.flatMap(blockTexts).join('')].every(
    (text) => text.trim() !== ''
  )

const textAt = (next: Texts, block: NewsCheckFlag['block']): string[] => {
  if (block === 'headline') return [next.title]
  if (block === 'standfirst') return [next.standfirst]
  const part = block === null ? undefined : next.body[block]
  return part ? blockTexts(part) : []
}

/**
 * @param next - The text as it is saved; its flags already point at its blocks
 * @returns The same doubts and flags when no sentence is new
 */
export const markEdited = (
  stored: Texts,
  next: Texts,
  { doubts, checkFlags }: { doubts: Doubt[]; checkFlags: NewsCheckFlag[] }
) => {
  const old = piecesIn(stored)
  const before = new Set(old)
  const after = [...new Set(piecesIn(next))]
  const changed = after.filter((piece) => !before.has(piece))
  const kept = after.filter((piece) => before.has(piece))
  const isReplaced = changed.length > 0 || after.length < before.size
  if (!isReplaced) return { doubts, checkFlags }
  // Words the article never had, as a conflict of its sources, say nothing
  // of an edit: only words that were there can be replaced.
  const isGone = (words: string, left: string[]) =>
    holdsIn(old, words) && !holdsIn(left, words)
  const stays = doubts.filter(({ code, quote }) => {
    if (code === 'empty') return !isFilled(next)
    if (code === 'checked') return changed.length === 0
    return !quote || !isGone(quote, kept)
  })
  const flags = checkFlags.filter(({ kind, text, block }) => {
    if (block === null || kind === 'source-conflict') return true
    const own = piecesOf(textAt(next, block))
    const untouched = own.filter((piece) => before.has(piece))
    return text ? !isGone(text, untouched) : untouched.length === own.length
  })
  const unchecked = changed.map((quote) => ({
    code: 'unsupported' as const,
    kind: 'unchecked',
    quote,
  }))
  return { doubts: [...stays, ...unchecked], checkFlags: flags }
}
