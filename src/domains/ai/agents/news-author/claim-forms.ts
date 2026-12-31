/**
 * A claim line in another form, written again as the prompt asks for it. Only
 * forms with one possible reading: what the line says is checked as ever, and
 * its quote against the page. Pure.
 *
 * @module domains/ai/agents/news-author/claim-forms
 */
const LINE_MARKS = /^(?:[-*•·–]\s+|\(?\d{1,2}[.)]\s+)/
/** `[S1 P2]`, or `P2` where only one source was given. */
const PLACE = String.raw`[[(]?\s*(?:S(\d{1,2})\s?)?P(\d{1,2})\s*[\])]?`
/** Its key is optional only as a field of its own. */
const AT = String.raw`(?:\|\s*(?:place=\s*)?|;\s*place=\s*)${PLACE}`
const QUOTED = String.raw`(?:quote=\s*)?(?:\\?"|[“'‘«])`
/** Place, then the quote to the end. */
const PLACE_FIRST = new RegExp(
  String.raw`^([^]*?)${AT}\s*(?:[|;:]\s*|(?=${QUOTED}))([^]+)$`,
  'i'
)
/** The quote, then its place at the end. */
const QUOTE_FIRST = new RegExp(
  String.raw`^([^]*?)[|;]\s*(${QUOTED}[^]+)${AT}$`,
  'i'
)
const PAIRS = [
  ['\\"', '\\"'],
  ['"', '"'],
  ['“', '”'],
  ['‘', '’'],
  ["'", "'"],
  ['«', '»'],
] as const
/** Without quotes around it, a mark may be the line's own. */
const MARKED = /\||;\s*[a-z]+\s*=/i

/** Marks of a list, a table or Markdown around the whole line. */
const bare = (line: string) => {
  let text = line.trim()
  for (let was = ''; was !== text;) {
    was = text
    text = text
      .replace(LINE_MARKS, '')
      .replace(/^(\*\*|`)([^]+)\1$/, '$2')
      .replace(/^\|([^]+)\|$/, '$1')
      .trim()
  }
  return text.replace(/^\*\*(\w+)\*\*/, '$1')
}

const unquoted = (given: string): string | null => {
  const text = given.replace(/^quote=\s*/i, '').trim()
  const closed = text.replace(/[.,;]$/, '')
  for (const [open, close] of PAIRS) {
    const isWhole =
      closed.length >= open.length + close.length &&
      closed.startsWith(open) &&
      closed.endsWith(close)
    if (isWhole) return closed.slice(open.length, -close.length).trim()
  }
  // Opened and never closed, it may be cut short.
  return MARKED.test(text) || /^\\?["“'‘«]/.test(text) ? null : text
}

const KEYS = ['novelty', 'kind', 'value', 'place', 'quote']

/** `{"novelty":"new","kind":...}` as a line, when its keys are ours. */
const ofJson = (text: string): string | null => {
  try {
    const { extras = {}, ...fields } = JSON.parse(text.replace(/,$/, ''))
    const isNested = typeof extras === 'object' && extras !== null
    const all: Record<string, unknown> = {
      ...fields,
      ...(isNested ? extras : { extras }),
    }
    const isOurs =
      KEYS.every((key) => key in all) &&
      Object.entries(all).every(
        ([key, value]) =>
          typeof value === 'string' && (key === 'quote' || !/[|;]/.test(value))
      )
    if (!isOurs) return null
    const { novelty, kind, value, place, quote, ...more } = all
    const said = Object.entries(more).map(([key, one]) => `${key}=${one}`)
    return `${novelty}|${kind}|${value}|${said.join(';') || '-'}|${place}|"${quote}"`
  } catch {
    return null
  }
}

/**
 * @param only - The number of the source, when there is one
 * @returns The line as it was asked for, or `null` when its form has no reading
 */
export const asAsked = (line: string, only?: number): string | null => {
  const text = bare(line)
  const flat = text.startsWith('{') ? ofJson(text) : text
  if (!flat) return null
  const first = PLACE_FIRST.exec(flat)
  const last = first ? null : QUOTE_FIRST.exec(flat)
  const [, fields, source, paragraph, given] = first ?? [
    ...(last ? [last[0], last[1], last[3], last[4], last[2]] : []),
  ]
  const from = source ?? only
  const quote = given ? unquoted(given) : null
  if (!fields || !paragraph || !from || !quote) return null
  const [novelty, ...rest] = fields.split('|')
  return [
    novelty.trim().toLowerCase(),
    (rest.shift() ?? '').trim().toLowerCase(),
    ...rest,
    `S${from}P${paragraph}`,
    `"${quote}"`,
  ].join('|')
}
