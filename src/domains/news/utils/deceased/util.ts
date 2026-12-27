/**
 * People a source calls dead: they join nothing, and a person decides how the
 * story names them. Pure.
 *
 * @module domains/news/utils/deceased/util
 */
const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
/** "Late" of a person, not of a night, a month or a year. */
const LATE =
  "\\blate(?![-’']| (?:night|last|this|on|in|at|by|\\d|spring|summer|fall|autumn|winter|january|february|march|april|may|june|july|august|september|october|november|december)\\b)"
/** Nothing that names somebody else in between. */
const NEAR = '(?:(?!\\b(?:and|y|with|con)\\b)[^.;:,]){0,60}'
const TRIBUTE =
  /\bposthumous\w*|\bpóstum\w+|\bin (?:loving )?memory of\b|\bdeceased\b|\ben memoria de\b/i
const BREAK = /(?<=[.!?])\s+(?=\p{Lu})/u

/** Does any text say this person died? */
export const isDeceased = (name: string, texts: string[]): boolean => {
  if (!name.includes(' ')) return false
  const family = escaped(name.split(' ').at(-1) as string)
  const before = new RegExp(
    `(?:${LATE}|\\b(?:deceased|fallecid[oa]|difunt[oa]))${NEAR} ${escaped(name)}`,
    'iu'
  )
  const after = new RegExp(
    `(?<!\\p{L})${family}(?!\\p{L})(?:(?!\\p{Lu}[\\p{L}'’-]+ \\p{Lu})[^.;]){0,90}?\\b(?:died|dies|passed away|passes away|falleci[oó]|muri[oó])\\b`,
    'u'
  )
  return texts
    .flatMap((text) => text.split(BREAK))
    .some(
      (text) =>
        before.test(text) ||
        after.test(text) ||
        (TRIBUTE.test(text) && text.includes(name))
    )
}

/** What the editor reads. */
export const deceasedNote = (names: string[]) =>
  `${names.join(', ')}: the sources say this person has died. Check by hand how the text names them and who has the role now`
