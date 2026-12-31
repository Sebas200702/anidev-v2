/**
 * A pronoun the pages never use for the person: an author's guess of who they
 * are.
 *
 * @module domains/news/services/composer/pronouns
 */
import type { NewsCheckFlag, NewsDraft } from '@news/types'
import { holds } from '@news/utils/source-claims/words'

const NAMES = /\p{Lu}[\p{L}\p{M}'’-]+(?: \p{Lu}[\p{L}\p{M}'’-]+){1,2}/gu
const FAMILIES = [/\b(?:he|him|his)\b/i, /\b(?:she|her|hers)\b/i]

export const guessedPronouns = (
  draft: NewsDraft,
  pages: string[]
): NewsCheckFlag[] =>
  draft.body.flatMap((part, block) => {
    if (part.type !== 'paragraph') return []
    return part.text.split(/(?<=[.!?])\s+/).flatMap((sentence) => {
      const names = sentence.match(NAMES) ?? []
      const said = pages.filter((page) => names.some((n) => holds(page, n)))
      if (said.length === 0) return []
      return FAMILIES.flatMap((family) => {
        const [word] = family.exec(sentence) ?? []
        return word && !said.some((page) => family.test(page))
          ? [{ kind: 'phrase' as const, text: word, block }]
          : []
      })
    })
  })
