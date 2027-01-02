/**
 * Bridge between the manga reader of the page and the cast link: what is
 * being read, and the page turns the TV remote asks for.
 *
 * @module domains/player/cast/manga-tv/store
 */
import type { PageTurn, TvChapter } from '@player/cast/protocol'

/** What the reader knows of the chapter; the link adds title and cover. */
export type MangaTvFacts = Omit<TvChapter, 'title' | 'coverUrl'>

let facts: MangaTvFacts | undefined
let turner: ((to: PageTurn) => void) | undefined
const listeners = new Set<() => void>()

/** Publishes the chapter on screen; the returned cleanup withdraws it. */
export const publishMangaTv = (
  next: MangaTvFacts | undefined,
  turn: (to: PageTurn) => void
) => {
  facts = next
  turner = turn
  for (const listener of listeners) listener()
  return () => {
    if (turner !== turn) return
    facts = undefined
    turner = undefined
  }
}

export const getMangaTv = () => facts

export const turnMangaTv = (to: PageTurn) => turner?.(to)

export const subscribeMangaTv = (listener: () => void) => {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}
