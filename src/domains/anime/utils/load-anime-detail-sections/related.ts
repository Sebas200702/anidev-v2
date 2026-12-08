/**
 * Pairs relation groups with their card payloads.
 *
 * @module domains/anime/utils/load-anime-detail-sections/related
 */
import type {
  AnimeCard,
  AnimeFullDetails,
  AnimeRelatedCard,
} from '@anime/types'

const toSentenceCase = (label: string) => {
  const trimmed = label.trim()
  return `${trimmed.charAt(0).toUpperCase()}${trimmed.slice(1).toLowerCase()}`
}

/**
 * First relation label per related id, in display order.
 *
 * @remarks
 * The catalog can hold the same group twice with different casing
 * (`Side story` / `side story`), so ids are deduplicated and the first label
 * wins.
 */
export const collectRelatedIds = (
  relations: AnimeFullDetails['relations']
): Map<number, string> => {
  const labels = new Map<number, string>()
  for (const { relation, entry } of relations) {
    for (const { relatedId } of entry) {
      if (!labels.has(relatedId)) {
        labels.set(relatedId, toSentenceCase(relation))
      }
    }
  }
  return labels
}

/** Joins cards with their relation label; cards keep the service order. */
export const pairRelatedCards = (
  labels: Map<number, string>,
  cards: AnimeCard[]
): AnimeRelatedCard[] =>
  cards.flatMap((anime) => {
    const relation = labels.get(anime.malId)
    return relation ? [{ relation, anime }] : []
  })
