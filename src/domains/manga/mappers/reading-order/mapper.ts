/**
 * Turns the sequel / prequel rows around a manga into its reading order.
 *
 * @module domains/manga/mappers/reading-order/mapper
 * @remarks
 * The chain is walked from the viewed work over the rows that can be trusted:
 * a row whose target id is also an anime is kept only when the manga shares a
 * title word with the work that links to it (else the row held an anime id,
 * Berserk → Pita-Ten). Adult titles are left out. Order is publication.
 */
import { sharesTitleWord } from '@manga/mappers/manga-related'
import type { MangaChainLink, MangaChainNode } from '@manga/types'
import { buildMediaUrl } from '@media/mappers/media-url'
import { buildCatalogHref } from '@utils/entity-route'
import type { ReadingOrderEntry } from './types'

const POSTER_WIDTH = 320

const isTrusted = (source: MangaChainNode, target: MangaChainNode): boolean => {
  if (source.isAdult || target.isAdult) return false
  if (target.animeTitle === null) return true
  return sharesTitleWord(
    [source.title, source.titleEnglish ?? ''],
    [target.title, target.titleEnglish]
  )
}

/** `light_novel` → `Light novel`. */
const typeLabel = (type: string): string => {
  const text = type.replaceAll('_', ' ').trim()
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`
}

const published = (node: MangaChainNode): string =>
  node.publishedFrom ?? (node.year ? `${node.year}-12-31` : '9999')

const toEntry = (
  node: MangaChainNode,
  position: number,
  rootId: number
): ReadingOrderEntry => ({
  malId: node.malId,
  position,
  href: buildCatalogHref('manga', node.malId, node.title),
  title: node.title,
  titleEnglish: node.titleEnglish,
  titleJapanese: node.titleJapanese,
  imageUrl: buildMediaUrl({
    entity: 'manga',
    type: 'cover',
    entity_id: node.malId,
    width: POSTER_WIDTH,
  }),
  meta: [
    typeLabel(node.type),
    node.year ? String(node.year) : '',
    node.volumes ? `${node.volumes} vol` : '',
  ]
    .filter(Boolean)
    .join(' · '),
  isCurrent: node.malId === rootId,
})

/**
 * @param rootId - The viewed work
 * @param nodes - Every manga of the chain
 * @param links - Stored `Sequel` / `Prequel` rows between them
 * @returns Entries in publication order; `[]` for fewer than two titles
 */
export const mapReadingOrder = (
  rootId: number,
  nodes: readonly MangaChainNode[],
  links: readonly MangaChainLink[]
): ReadingOrderEntry[] => {
  const byId = new Map(nodes.map((node) => [node.malId, node]))
  const neighbours = new Map<number, number[]>()
  const connect = (from: number, to: number) =>
    neighbours.set(from, [...(neighbours.get(from) ?? []), to])
  for (const { mangaId, relatedId } of links) {
    const source = byId.get(mangaId)
    const target = byId.get(relatedId)
    if (!source || !target || !isTrusted(source, target)) continue
    connect(mangaId, relatedId)
    connect(relatedId, mangaId)
  }
  const seen = new Set([rootId])
  for (const id of seen) {
    for (const next of neighbours.get(id) ?? []) seen.add(next)
  }
  if (seen.size < 2) return []
  return [...seen]
    .flatMap((id) => byId.get(id) ?? [])
    .toSorted(
      (a, b) => published(a).localeCompare(published(b)) || a.malId - b.malId
    )
    .map((node, index) => toEntry(node, index + 1, rootId))
}
