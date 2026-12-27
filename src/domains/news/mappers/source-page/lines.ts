/**
 * The visible lines of one element of a foreign page, in one linear pass with
 * limits of depth and tags. Attributes give no text.
 *
 * @module domains/news/mappers/source-page/lines
 */
import { decodeEntities } from './entities'
import { attributesOf, isHidden } from './hidden'

const MAX_DEPTH = 200
const MAX_TAGS = 30_000
const VOID =
  /^(area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/
/** Their content is no text of the article. */
const RAW = /^(script|style|textarea|noscript|template|title)$/
const BREAKS =
  /^(br|p|li|h\d|div|section|article|tr|td|dt|dd|ul|ol|figure|blockquote|table)$/
const NAME = /<(\/?)([a-zA-Z][\w:-]*)/y

/** The `>` that ends a tag, past quoted values; -1 when there is none. */
const endOf = (html: string, from: number): number => {
  let quote = ''
  for (let at = from; at < html.length; at++) {
    const char = html[at]
    if (quote) {
      if (char === quote) quote = ''
    } else if (char === '>') return at
    else if ((char === '"' || char === "'") && /[=\s]/.test(html[at - 1])) {
      quote = char
    }
  }
  return -1
}

const afterRaw = (html: string, name: string, from: number): number => {
  const close = new RegExp(`</${name}(?![\\w:-])`, 'gi')
  close.lastIndex = from
  const end = close.exec(html) ? html.indexOf('>', close.lastIndex) : -1
  return end < 0 ? html.length : end + 1
}

interface Open {
  name: string
  isHidden: boolean
  isBody: boolean
}

export const visibleLines = (html: string, bodyClass: string): string[] => {
  const lines: string[] = []
  const open: Open[] = []
  let line = ''
  let tags = 0
  let at = 0
  let isDone = false
  const isInside = () =>
    open.some(({ isBody }) => isBody) && !open.at(-1)?.isHidden
  const flush = () => {
    const text = line.replace(/\s+/g, ' ').trim()
    if (text) lines.push(text)
    line = ''
  }
  const take = (text: string) => {
    if (isInside()) line += text
  }
  const close = (name: string) => {
    const index = open.findLastIndex((element) => element.name === name)
    if (index < 0) return
    isDone = open.splice(index).some(({ isBody }) => isBody)
  }
  while (at < html.length && !isDone && tags++ < MAX_TAGS) {
    const start = html.indexOf('<', at)
    if (start < 0) break
    take(html.slice(at, start))
    if (html.startsWith('<!', start) || html.startsWith('<?', start)) {
      const isComment = html.startsWith('<!--', start)
      const end = html.indexOf(isComment ? '-->' : '>', start + 2)
      if (end < 0) break
      at = end + (isComment ? 3 : 1)
      continue
    }
    NAME.lastIndex = start
    const tag = NAME.exec(html)
    if (!tag) {
      take('<')
      at = start + 1
      continue
    }
    const end = endOf(html, NAME.lastIndex)
    if (end < 0) break
    const raw = html.slice(start + tag[0].length, end)
    const name = tag[2].toLowerCase()
    at = end + 1
    if (BREAKS.test(name)) flush()
    if (tag[1]) close(name)
    else if (RAW.test(name)) at = afterRaw(html, name, at)
    else if (!VOID.test(name) && !raw.endsWith('/')) {
      // An unclosed paragraph ends where the next one starts.
      if (name === 'p' && open.at(-1)?.name === 'p') open.pop()
      if (open.length >= MAX_DEPTH) break
      const attributes = attributesOf(raw)
      const parent = open.at(-1)
      const isBody =
        !open.some((element) => element.isBody) &&
        (attributes.get('class') ?? '').split(/\s+/).includes(bodyClass)
      open.push({
        name,
        isBody,
        isHidden:
          !isBody && (parent?.isHidden === true || isHidden(name, attributes)),
      })
    }
  }
  flush()
  return lines.map(decodeEntities)
}
