/**
 * Unit tests for the franchise components helper (S19).
 *
 * @module domains/search/__tests__/repositories/anime-franchise-components
 */
import {
  FRANCHISE_RELATION_TYPES,
  seedLinks,
  toComponents,
} from '@search/repositories/anime-franchise/components'
import { describe, expect, it } from 'vitest'

describe('toComponents', () => {
  it('merges seeds linked transitively and keeps others apart, deterministically', () => {
    const links = [
      { seed: 9, reached: 9 },
      { seed: 5, reached: 5 },
      { seed: 5, reached: 3 },
      { seed: 3, reached: 5 },
      { seed: 3, reached: 3 },
      { seed: 3, reached: 7 },
      { seed: 7, reached: 7 },
    ]
    expect(toComponents(links)).toEqual([[3, 5, 7], [9]])
    expect(toComponents([...links].reverse())).toEqual([[3, 5, 7], [9]])
  })

  it('returns nothing without links', () => {
    expect(toComponents([])).toEqual([])
  })

  it('counts franchise relations only (no adaptations or loose links)', () => {
    expect(FRANCHISE_RELATION_TYPES).not.toContain('Adaptation')
    expect(FRANCHISE_RELATION_TYPES).not.toContain('Other')
    expect(FRANCHISE_RELATION_TYPES).toContain('Sequel')
  })
})

/** Reference: per-seed fixed-point closure over directed edges taken both ways. */
const reference = (
  seeds: number[],
  edges: [number, number][],
  depth: number
) => {
  const out: { seed: number; reached: number }[] = []
  for (const seed of seeds) {
    let seen = new Set([seed])
    for (let i = 0; i < depth; i++) {
      const next = new Set(seen)
      for (const [a, b] of edges) {
        if (seen.has(a)) next.add(b)
        if (seen.has(b)) next.add(a)
      }
      seen = next
    }
    for (const reached of seeds)
      if (seen.has(reached)) out.push({ seed, reached })
  }
  return out
}

describe('seedLinks', () => {
  // 1-2-3-4-5-6-7-8-9 chain, a 10-11-12 cycle, 13 isolated, 14 -> 1 branch
  const edges: [number, number][] = [
    ...[1, 2, 3, 4, 5, 6, 7, 8].map((n): [number, number] => [n, n + 1]),
    [10, 11],
    [11, 12],
    [12, 10],
    [14, 1],
  ]
  const nodes = [...Array.from({ length: 14 }, (_, i) => i + 1)]

  it('matches the per-seed reference on a fixture graph and caps hops', () => {
    for (const seeds of [
      [1, 7],
      [1, 8],
      [1, 9],
      [2, 14, 9],
      [10, 12, 13],
      nodes,
    ]) {
      const got = seedLinks(seeds, nodes, edges, 6)
      const key = (l: { seed: number; reached: number }) =>
        `${l.seed}>${l.reached}`
      expect(got.map(key).sort()).toEqual(
        reference(seeds, edges, 6).map(key).sort()
      )
    }
    expect(toComponents(seedLinks([1, 7], nodes, edges, 6))).toEqual([[1, 7]])
    expect(toComponents(seedLinks([1, 8], nodes, edges, 6))).toEqual([[1], [8]])
  })

  it('drops seeds that are not nodes of the walk (adult or unknown)', () => {
    expect(seedLinks([1, 99], [1, 2], [[1, 2]], 6)).toEqual([
      { seed: 1, reached: 1 },
    ])
  })
})

/** Deterministic PRNG (mulberry32). */
const rng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

describe('seedLinks (seeded random graphs)', () => {
  const key = (l: { seed: number; reached: number }) => `${l.seed}>${l.reached}`

  it('matches the reference on random graphs, including seeds at depth 6 and 7', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const rand = rng(seed)
      const size = 10 + Math.floor(rand() * 20)
      const nodes = Array.from({ length: size }, (_, i) => i + 1)
      const edges: [number, number][] = []
      for (let i = 0; i < size * 1.2; i++) {
        edges.push([
          1 + Math.floor(rand() * size),
          1 + Math.floor(rand() * size),
        ])
      }
      const seeds = nodes.filter(() => rand() < 0.5)
      const got = seedLinks(seeds, nodes, edges, 6)
      expect(got.map(key).sort()).toEqual(
        reference(seeds, edges, 6).map(key).sort()
      )
    }
  })

  it('links seeds exactly 6 hops apart and not 7 on a path', () => {
    const nodes = Array.from({ length: 8 }, (_, i) => i + 1)
    const edges = nodes.slice(0, -1).map((n): [number, number] => [n, n + 1])
    expect(toComponents(seedLinks([1, 7], nodes, edges, 6))).toEqual([[1, 7]])
    expect(toComponents(seedLinks([1, 8], nodes, edges, 6))).toEqual([[1], [8]])
    for (const seeds of [
      [1, 7],
      [1, 8],
    ]) {
      expect(seedLinks(seeds, nodes, edges, 6).map(key).sort()).toEqual(
        reference(seeds, edges, 6).map(key).sort()
      )
    }
  })
})
