/**
 * The lists of an entry, as a `catalog` block draws them. Pure.
 *
 * @module domains/news/utils/illustrate/sections
 */
import { nameKey } from '@news/utils/story-input/clashes'
import type { CatalogContext } from '@news/utils/story-input'
import type { CatalogSections } from './types'

/** Texts that stand where no synopsis is. */
const EMPTY = /^\W*(?:no (?:synopsis|description|information)\b|unknown\b)/i
const CREDIT = /(?<!\s)\s*(?:\[Written by [^\]]*\]|\(Source:[^)]*\))\s*$/i

export const synopsisOf = (text?: string | null) => {
  const clean = (text ?? '').replace(CREDIT, '').trim()
  return clean && !EMPTY.test(clean) ? clean : undefined
}

const filled = <T>(list: T[]) => (list.length ? list : undefined)

/** A single season is no list of seasons. */
const seasonsOf = ({ previous, announced }: CatalogContext) => {
  const all = announced
    ? [...previous.filter((s) => s.title !== announced.title), announced]
    : previous
  return all.length > 1 ? all : undefined
}

export const catalogSections = (
  context: CatalogContext | null | undefined
): CatalogSections =>
  context
    ? {
        synopsis: synopsisOf(context.synopsis),
        seasons: seasonsOf(context),
        staff: filled(context.staff),
        cast: filled(context.cast),
        songs: filled(context.holds.songs),
      }
    : {}

const dead = (names: readonly string[]) => {
  const keys = new Set(names.map(nameKey))
  return (name: string) => keys.has(nameKey(name))
}

/** The lists without the people who died; one left empty goes. */
export const withoutDead = (
  held: CatalogSections,
  names: readonly string[] = []
): CatalogSections => {
  if (names.length === 0) return held
  const isDead = dead(names)
  return {
    ...held,
    cast: filled(
      held.cast?.filter((c) => !isDead(c.character) && !isDead(c.actor)) ?? []
    ),
    staff: filled(held.staff?.filter((c) => !isDead(c.name)) ?? []),
    songs: filled(
      held.songs?.map((song) => ({
        ...song,
        artist: song.artist
          .split(', ')
          .filter((artist) => !isDead(artist))
          .join(', '),
      })) ?? []
    ),
  }
}
