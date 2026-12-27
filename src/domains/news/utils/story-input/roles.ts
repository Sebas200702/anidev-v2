/**
 * One role, one voice. Two people for it, and no word of why, is a doubt for
 * the editor: neither is told.
 *
 * @module domains/news/utils/story-input/roles
 */
import { fold, nameKey } from './clashes'
import type { Claim } from './types'

/** The same character may have a voice for each age. */
const AGE = /\b(?:young|child|childhood|kid|adult|old|teen\w*)\b/

const wordsOf = (role: string): string[] =>
  fold(role).match(/[\p{L}\p{N}]+/gu) ?? []

const partsOf = ({ text }: { text: string }) => {
  const [role, name = ''] = text.split(': ')
  return { role, name, words: wordsOf(role) }
}
type Part = ReturnType<typeof partsOf>

/** "Ran" is "Ran Mori"; "Young Ran" is another part. */
const isSameRole = (a: Part, b: Part) => {
  if (AGE.test(a.words.join(' ')) !== AGE.test(b.words.join(' '))) return false
  const [few, many] =
    a.words.length < b.words.length ? [a.words, b.words] : [b.words, a.words]
  return few.length > 0 && few.every((word) => many.includes(word))
}

export const oneVoiceEach = (claims: Claim[]) => {
  const cast = claims.flatMap((claim) =>
    claim.kind === 'cast' && claim.text.includes(': ')
      ? [{ claim, ...partsOf(claim) }]
      : []
  )
  const pairs = cast.flatMap((a, index) =>
    cast
      .slice(index + 1)
      .filter((b) => isSameRole(a, b) && nameKey(a.name) !== nameKey(b.name))
      .map((b) => [a, b])
  )
  const doubled = new Set<Claim>(pairs.flat().map(({ claim }) => claim))
  return {
    claims: claims.filter((claim) => !doubled.has(claim)),
    conflicts: pairs.map(
      ([a, b]) =>
        `The sources give two people for the role of ${a.role}, ${a.name} and ${b.name}, and do not say why`
    ),
  }
}
