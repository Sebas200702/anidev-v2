/**
 * Splits the free `about` text of characters and people into facts and prose.
 *
 * @module domains/people/utils/about-facts/util
 * @remarks
 * MAL stores facts as `Key: value` lines inside the biography (`Eyes: brown`,
 * `Blood type: B`). Lines that do not look like a fact stay prose, so a
 * sentence with a colon is never cut into a row. AniList markup is handled:
 * `__Key:__ value` and `**Key:** value` lines are facts and `~!spoiler!~` fragments are dropped.
 */
import {
  FACT_LABEL_MAX_LENGTH,
  FACT_LABEL_MAX_WORDS,
  FACT_VALUE_MAX_LENGTH,
  SOCIAL_FACT_LABELS,
} from './constants'
import type { AboutFact, ParsedAbout } from './types'

const FACT_LINE = /^(\p{L}[\p{L} '()/&.-]*):\s*(\S.*)$/u
/** Markdown `**Label:** value` / `**Label**: value` at the start of a line. */
const BOLD_FACT_LINE = /^\*\*([^*:]+?)(?::\*\*|\*\*:)\s*(\S.*)$/u
const TRAILING_PUNCTUATION = new Set([',', ';'])
const SPOILER = /~!.*?!~/gs
const EMPTY_FACT = /^\p{L}[\p{L} '()/&.-]{0,29}:$/u
const SOCIAL_LABELS = new Set<string>(SOCIAL_FACT_LABELS)

const stripTrailingPunctuation = (value: string): string => {
  let end = value.length
  while (
    end > 0 &&
    (TRAILING_PUNCTUATION.has(value[end - 1]) || /\s/.test(value[end - 1]))
  )
    end -= 1
  return value.slice(0, end)
}

const capitalize = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1)

const toFact = (line: string): AboutFact | undefined => {
  const match = FACT_LINE.exec(line)
  if (!match) return undefined
  const label = match[1].trim()
  const value = stripTrailingPunctuation(match[2])
  const isLabel =
    label.length <= FACT_LABEL_MAX_LENGTH &&
    label.split(/\s+/).length <= FACT_LABEL_MAX_WORDS
  const isValue =
    value !== '' &&
    value.length <= FACT_VALUE_MAX_LENGTH &&
    !value.startsWith('//')
  if (!isLabel || !isValue) return undefined
  return { label: capitalize(label), value: capitalize(value) }
}

/**
 * Parses an `about` text.
 *
 * @param about - Raw text, `null` when unknown
 * @returns Facts in source order (social lines and repeated labels removed)
 * and the remaining prose
 *
 * @example
 * ```ts
 * parseAbout('Eyes: brown\nHair: black,')
 * // { facts: [{ label: 'Eyes', value: 'Brown' }, { label: 'Hair', value: 'Black' }], prose: '' }
 * ```
 */
export const parseAbout = (about: string | null | undefined): ParsedAbout => {
  const facts: AboutFact[] = []
  const labels = new Set<string>()
  const prose: string[] = []
  // AniList markup: `__Key:__ value` for facts, `~!…!~` around spoilers.
  const text = (about ?? '').replace(SPOILER, '').replaceAll('__', '')
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim()
    if (EMPTY_FACT.test(line)) continue
    const fact = line
      ? toFact(line.replace(BOLD_FACT_LINE, '$1: $2'))
      : undefined
    if (!fact) {
      prose.push(line)
      continue
    }
    const key = fact.label.toLowerCase()
    if (SOCIAL_LABELS.has(key) || labels.has(key)) continue
    labels.add(key)
    facts.push(fact)
  }
  return {
    facts,
    prose: prose
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim(),
  }
}
