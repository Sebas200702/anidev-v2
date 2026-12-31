/**
 * Which voice of a character to name. The catalog keeps several Japanese ones,
 * a child's too, and marks none as the main one. Pure.
 *
 * @module domains/news/utils/voices/util
 */
import { nameKey } from '@news/utils/story-input/clashes'
import { readSignalFacts } from '@news/utils/story-input/signal-facts'

/** Whether the sources say this actor voices this character. */
export type Voices = (character: string, actor: string) => boolean

const pair = (character: string, actor: string) =>
  `${nameKey(character)}:${nameKey(actor)}`

/** @param facts - `news_signal.facts` of the story, as stored */
export const namedVoices = (facts: unknown[]): Voices => {
  const claims = facts.flatMap((raw) => readSignalFacts(raw).claims)
  const named = new Set(
    claims.flatMap((claim) => {
      if (claim.kind !== 'cast') return []
      const [character, actor] = claim.text.split(': ')
      return actor ? [pair(character, actor)] : []
    })
  )
  return (character, actor) => named.has(pair(character, actor))
}

interface Voice {
  language: string
  person: { name: string }
}

/**
 * @returns The one the sources name, or the only one there is; `null` when
 * that cannot be told. `all` are the Japanese voices.
 */
export const voiceOf = <T extends Voice>(
  character: string,
  voices: T[] | null | undefined,
  isNamed: Voices
): { actor: T | null; all: T[] } => {
  const all = voices?.filter((v) => v.language === 'Japanese') ?? []
  const named = all.filter((v) => isNamed(character, v.person.name))
  const pool = named.length > 0 ? named : all
  return { actor: pool.length === 1 ? pool[0] : null, all }
}
