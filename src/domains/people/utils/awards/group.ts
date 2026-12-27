/**
 * One group per awarding body.
 *
 * @module domains/people/utils/awards/group
 */
import { splitAward } from './split'
import type { AwardGroup, AwardKind } from './types'

const STAR = /\b(hall|walk) of fame\b/i
const MEDAL =
  /\b(order|medal|chevalier|commander|commandeur|knight|officer|companion|dame|decoration|cross|legion of honou?r|cultural merit)\b|\bstar$/i

/** `Damon Knight … Award` is a prize; `Gold Medal award` stays a medal. */
const PRIZE = /^(?!.*\bmedal\b).*\b(award|prize)\b/i

const kindOf = (value: string): AwardKind => {
  if (STAR.test(value)) return 'star'
  return MEDAL.test(value) && !PRIZE.test(value) ? 'medal' : 'trophy'
}

/** `Saturn Award` and `Saturn Awards` are one body. */
const keyOf = (body: string): string =>
  body.toLowerCase().replace(/ awards?$/, '')

/** Groups in the given order, those with several categories ahead. */
export const groupAwards = (values: string[]): AwardGroup[] => {
  const groups = new Map<string, AwardGroup>()
  for (const value of values) {
    const { body, category } = splitAward(value)
    const key = keyOf(body)
    const group = groups.get(key) ?? {
      title: body,
      kind: kindOf(value),
      count: 0,
      categories: [],
    }
    groups.set(key, group)
    group.count += 1
    if (/ award$/i.test(body) && / awards$/i.test(group.title))
      group.title = body
    if (category && !group.categories.includes(category))
      group.categories.push(category)
  }
  const several = (group: AwardGroup) => Number(group.categories.length > 1)
  return [...groups.values()].sort((a, b) => several(b) - several(a))
}
