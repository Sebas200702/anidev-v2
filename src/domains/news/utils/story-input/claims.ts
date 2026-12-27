/**
 * One claim per fact: who tells it, and whether anybody calls it known. What
 * outlets dispute leaves the claims, and the doubt shows both values.
 *
 * @module domains/news/utils/story-input/claims
 */
import { nameKey } from './clashes'
import { disputesOf, slotOf } from './disputes'
import { saysAsMuch } from './dates'
import { keyOf, roleGroup } from './keys'
import type { Read } from './signal-facts'
import { type Claim, type ClaimValue, NOVELTIES } from './types'

/** Same day, or a day inside the month another outlet gives. */
const supports = (claim: ClaimValue, other: ClaimValue): boolean => {
  if (claim.kind !== 'date' || other.kind !== 'date') {
    return keyOf(claim) === keyOf(other)
  }
  const [said, given] = [claim.date, other.date]
  return (
    roleGroup(said.role) === roleGroup(given.role) &&
    saysAsMuch(given.value, said.value)
  )
}

const isBareName = (claim: ClaimValue, all: ClaimValue[]) =>
  claim.kind === 'cast' &&
  !claim.text.includes(': ') &&
  all.some(
    (other) =>
      other.kind === 'cast' &&
      other.text.includes(': ') &&
      nameKey(other.text.split(': ')[1]) === nameKey(claim.text)
  )

export const mergeClaims = (reads: Read[]) => {
  const disputes = disputesOf(reads)
  const disputed = new Set(disputes.map(({ label }) => label))
  const given = reads.flatMap(({ claims, source }) =>
    claims.map((claim) => ({ ...claim, source }))
  )
  const merged = new Map<string, Claim>()
  for (const { source: _, ...claim } of given) {
    const slot = slotOf(claim)?.[0]
    if (slot && disputed.has(slot)) continue
    if (isBareName(claim, given)) continue
    const key = keyOf(claim)
    const old = merged.get(key)
    const labels = [claim.novelty, old?.novelty]
    // What one outlet calls known is no news, whoever else tells it.
    const novelty = NOVELTIES.find((label) => labels.includes(label))
    const outlets = given.filter((one) => supports(claim, one))
    const regions = [old, claim].flatMap((c) =>
      c?.kind === 'stream' && c.region ? [c.region] : []
    )
    merged.set(key, {
      ...(old ?? claim),
      ...(claim.kind === 'stream' && { region: regions[0] ?? '' }),
      novelty: novelty ?? 'unknown',
      outlets: [...new Set(outlets.map((one) => one.source))],
    } as Claim)
  }
  return {
    claims: [...merged.values()],
    conflicts: disputes.flatMap(({ lines }) => lines),
  }
}
