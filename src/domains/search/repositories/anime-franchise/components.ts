/**
 * Pure helpers of the anime-franchise repository (S19).
 *
 * @module domains/search/repositories/anime-franchise/components
 */

import type { FranchiseEdge, FranchiseLink } from './types'

/**
 * `anime_relation` types that mean "same franchise" (adaptations, characters
 * and loose `Other` links excluded). Mirrors `scripts/scene-index/pick-db.ts`.
 */
export const FRANCHISE_RELATION_TYPES = [
  'Sequel',
  'Prequel',
  'Side Story',
  'Alternative Setting',
  'Alternative Version',
  'Parent Story',
  'Full Story',
  'Spin-off',
  'Summary',
] as const

/**
 * `anime.type` values (lower case) the walk expands from. Any other type
 * (Special, Music, PV, CM, TV Special, NULL) is a leaf: reached and kept, but
 * never expanded, so a crossover special cannot bridge two franchises. Seeds
 * expand whatever their type.
 */
export const FRANCHISE_EXPANDING_TYPES = ['tv', 'movie', 'ova', 'ona'] as const

/** Relation hops walked from each seed. */
export const FRANCHISE_MAX_DEPTH = 6

/**
 * Connected components of the seeds, from the links between them. Every seed
 * that appears (even only linked to itself) is in exactly one component.
 * Deterministic: ids sorted inside a component, components by smallest id.
 */
export function toComponents(links: FranchiseLink[]): number[][] {
  const parent = new Map<number, number>()
  const find = (x: number): number => {
    let root = x
    while (parent.get(root) !== root) root = parent.get(root) ?? root
    return root
  }
  const add = (x: number) => {
    if (!parent.has(x)) parent.set(x, x)
  }
  for (const { seed, reached } of links) {
    add(seed)
    add(reached)
    const a = find(seed)
    const b = find(reached)
    if (a !== b) parent.set(Math.max(a, b), Math.min(a, b))
  }
  const groups = new Map<number, number[]>()
  for (const id of parent.keys()) {
    const root = find(id)
    groups.set(root, [...(groups.get(root) ?? []), id])
  }
  return [...groups.values()]
    .map((ids) => ids.sort((a, b) => a - b))
    .sort((a, b) => (a[0] ?? 0) - (b[0] ?? 0))
}

/**
 * Per-seed reachability over the edges of one set-based walk: a link
 * `seed -> reached` for every seed within `maxDepth` hops of `seed`
 * (itself included). Seeds missing from `nodes` (adult or unknown) are
 * dropped.
 */
export function seedLinks(
  seeds: number[],
  nodes: number[],
  edges: FranchiseEdge[],
  maxDepth: number
): FranchiseLink[] {
  const known = new Set(nodes)
  const adjacent = new Map<number, number[]>()
  for (const [a, b] of edges) {
    adjacent.set(a, [...(adjacent.get(a) ?? []), b])
    adjacent.set(b, [...(adjacent.get(b) ?? []), a])
  }
  const wanted = new Set(seeds)
  const links: FranchiseLink[] = []
  for (const seed of new Set(seeds)) {
    if (!known.has(seed)) continue
    const seen = new Set([seed])
    let frontier = [seed]
    for (let hop = 0; hop < maxDepth && frontier.length > 0; hop++) {
      const next: number[] = []
      for (const node of frontier) {
        for (const other of adjacent.get(node) ?? []) {
          if (!seen.has(other)) {
            seen.add(other)
            next.push(other)
          }
        }
      }
      frontier = next
    }
    for (const reached of seen) {
      if (wanted.has(reached)) links.push({ seed, reached })
    }
  }
  return links
}
