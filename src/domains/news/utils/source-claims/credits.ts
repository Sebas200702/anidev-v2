/**
 * The credits a page lists line by line, read by code: a line that is only a
 * job and a name, or a name and a part, ties that person to it and says nothing
 * else. Whether it is news is judged like any other claim.
 *
 * @module domains/news/utils/source-claims/credits
 */
import type { QuotedClaim } from '@ai/agents'
import type { SourcePage } from '@ai/tools'
import { isJob, isPart } from './job-words'

const NAME = /^\p{Lu}[\p{L}\p{M}\d'.-]*(?: \p{Lu}[\p{L}\p{M}\d'.-]*){0,3}$/u
export const JOB_LINE = /^([^:.!?]{3,60}):\s*([^:]{2,80})$/u
const ROLE_LINE = /^(.{3,40}?) (?:as|plays) ([^.:;]{2,60})\.?$/u
/** `an anime by Kyoto Animation`: a studio by its own name. */
const STUDIO =
  /\b(?:anime|series|film) by ((?:\p{Lu}[\p{L}\p{M}\d.'-]* ){1,3}(?:Animation|Studios?|Works|Pictures|Production))\b/u

type Credit = Pick<QuotedClaim, 'kind' | 'value' | 'extras' | 'quote'>

const jobs = (line: string): Credit[] => {
  const [, role, names] = JOB_LINE.exec(line) ?? []
  if (!role || !isJob(role)) return []
  return names
    .split(/,\s*/)
    .filter((name) => NAME.test(name))
    .map((value) => ({
      kind: 'staff',
      value,
      extras: { role },
      quote: line,
    }))
}

const parts = (line: string): Credit[] => {
  const [, value, role] = ROLE_LINE.exec(line) ?? []
  if (!role || !NAME.test(value) || !value.includes(' ') || !isPart(role)) {
    return []
  }
  return [{ kind: 'cast', value, extras: { role }, quote: line }]
}

const studios = (line: string): Credit[] => {
  const [quote, value] = STUDIO.exec(line) ?? []
  return quote && value ? [{ kind: 'studio', value, extras: {}, quote }] : []
}

export const creditClaims = (
  pages: readonly Pick<SourcePage, 'number' | 'paragraphs'>[]
): QuotedClaim[] =>
  pages.flatMap(({ number, paragraphs }) =>
    paragraphs.flatMap((line, at) =>
      [...jobs(line), ...parts(line), ...studios(line)].map((credit) => ({
        ...credit,
        novelty: 'new' as const,
        source: number,
        paragraph: at + 1,
      }))
    )
  )
