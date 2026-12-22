/**
 * Gives everyone in the room a colour nobody else has.
 *
 * @module domains/party/session/tones
 * @remarks
 * The host first, then in order of arrival; whoever comes later takes the
 * first free one, so nobody changes colour while they are here.
 */
import type { PartyMember } from './types'

const byArrival = (a: PartyMember, b: PartyMember) =>
  Number(b.role === 'host') - Number(a.role === 'host') ||
  a.joinedAt.localeCompare(b.joinedAt)

const firstFree = (taken: ReadonlySet<number | undefined>) => {
  let tone = 0
  while (taken.has(tone)) tone++
  return tone
}

export const withTones = (
  members: readonly PartyMember[]
): readonly PartyMember[] => {
  if (members.every(({ tone }) => tone !== undefined)) return members
  const tones = new Map(members.map(({ userId, tone }) => [userId, tone]))
  for (const { userId } of members.toSorted(byArrival))
    if (tones.get(userId) === undefined)
      tones.set(userId, firstFree(new Set(tones.values())))
  return members.map((member) => ({
    ...member,
    tone: tones.get(member.userId),
  }))
}
