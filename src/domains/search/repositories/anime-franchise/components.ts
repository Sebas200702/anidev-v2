/**
 * Pure helpers of the anime-franchise repository (S19).
 *
 * @module domains/search/repositories/anime-franchise/components
 */

import type { FranchiseLink } from './types'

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
