/**
 * One group per awarding body.
 *
 * @module domains/people/utils/awards/group
 */
import { splitAward } from './split'
import type { AwardGroup, AwardItem, AwardKind, AwardWin } from './types'

const STAR = /\b(hall|walk) of fame\b/i
const MEDAL =
  /(?:\b(order|medal|chevalier|commander|commandeur|knight|officer|companion|dame|decoration|cross|legion of honou?r|cultural merit)\b)|(?:\bstar$)/i

/** `Damon Knight … Award` is a prize; `Gold Medal award` stays a medal. */
const PRIZE = /^(?!.*\bmedal\b).*\b(award|prize)\b/i

const kindOf = (value: string): AwardKind => {
  if (STAR.test(value)) return 'star'
  return MEDAL.test(value) && !PRIZE.test(value) ? 'medal' : 'trophy'
}

/** `Saturn Award` and `Saturn Awards` are one body. */
const keyOf = (body: string): string =>
  body.toLowerCase().replace(/ awards?$/, '')

const byYear = (a: AwardWin, b: AwardWin) =>
  (a.year ?? Infinity) - (b.year ?? Infinity)

const allWins = (group: AwardGroup) => [
  ...group.wins,
  ...group.categories.flatMap((category) => category.wins),
]

const latest = (group: AwardGroup): number =>
  Math.max(0, ...allWins(group).map((win) => win.year ?? 0))

const add = (
  group: AwardGroup,
  category: string | undefined,
  wins: AwardWin[]
) => {
  if (!category) {
    group.wins = [...group.wins, ...wins].sort(byYear)
    return
  }
  const found = group.categories.find((held) => held.name === category)
  if (found) found.wins = [...found.wins, ...wins].sort(byYear)
  else group.categories.push({ name: category, wins })
}

/** Most wins first, then the most recent year, then the given order. */
export const groupAwards = (awards: AwardItem[]): AwardGroup[] => {
  const groups = new Map<string, AwardGroup>()
  for (const { name, wins } of awards) {
    const { body, category } = splitAward(name)
    const key = keyOf(body)
    const group = groups.get(key) ?? {
      title: body,
      kind: kindOf(name),
      count: 0,
      wins: [],
      categories: [],
    }
    groups.set(key, group)
    group.count += wins.length || 1
    if (/ award$/i.test(body) && / awards$/i.test(group.title))
      group.title = body
    add(group, category, wins)
  }
  return [...groups.values()].sort(
    (a, b) => b.count - a.count || latest(b) - latest(a)
  )
}
