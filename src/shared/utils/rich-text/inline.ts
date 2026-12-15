/**
 * Inline parser: marks, links and spoilers inside one paragraph.
 *
 * @module shared/utils/rich-text/inline
 * @remarks
 * Linear by construction: closing delimiters and bracket pairs are indexed in
 * one pass per slice, and nesting is capped, so hostile input (thousands of
 * unclosed markers) cannot trigger quadratic scans. Unmatched markers stay
 * literal text.
 */
import { RICH_TEXT_MAX_DEPTH, RICH_TEXT_MAX_HREF_LENGTH } from './constants'
import { sanitizeHref } from './href'
import type { RichInline, RichLinkNode, RichTextNode } from './types'

interface Marks {
  bold?: true
  italic?: true
}

const isSpace = (char: string | undefined): boolean =>
  char === undefined || /\s/.test(char)
const isWord = (char: string | undefined): boolean =>
  char !== undefined && /[\p{L}\p{N}]/u.test(char)

const textNode = (value: string, marks: Marks): RichTextNode => ({
  type: 'text',
  value,
  ...(marks.bold && { bold: true as const }),
  ...(marks.italic && { italic: true as const }),
})

/** Joins neighbouring text nodes with the same marks. */
const mergeText = (nodes: RichInline[]): RichInline[] => {
  const merged: RichInline[] = []
  for (const node of nodes) {
    const last = merged[merged.length - 1]
    if (
      node.type === 'text' &&
      last?.type === 'text' &&
      !node.bold === !last.bold &&
      !node.italic === !last.italic
    ) {
      last.value += node.value
    } else {
      merged.push(node)
    }
  }
  return merged
}

/** Valid closing positions of each delimiter, ascending. */
const indexClosers = (src: string) => {
  const bold: number[] = []
  const star: number[] = []
  const under: number[] = []
  for (let i = 1; i < src.length; i += 1) {
    const char = src[i]
    if (isSpace(src[i - 1])) continue
    if (char === '*' && src[i + 1] === '*' && src[i - 1] !== '*') {
      bold.push(i)
      i += 1
    } else if (char === '*' && src[i + 1] !== '*' && src[i - 1] !== '*') {
      star.push(i)
    } else if (char === '_' && !isWord(src[i + 1])) {
      under.push(i)
    }
  }
  return { '**': bold, '*': star, _: under }
}

/** Matching `]` of every `[`, by bracket balance. */
const indexBrackets = (src: string): Map<number, number> => {
  const pairs = new Map<number, number>()
  const open: number[] = []
  for (let i = 0; i < src.length; i += 1) {
    if (src[i] === '[') open.push(i)
    else if (src[i] === ']' && open.length > 0) pairs.set(open.pop() ?? 0, i)
  }
  return pairs
}

/** End of the `(target)` group starting at `from` (the `(`), or -1. */
const findTargetEnd = (src: string, from: number): number => {
  let depth = 0
  const limit = Math.min(src.length, from + RICH_TEXT_MAX_HREF_LENGTH)
  for (let i = from; i < limit; i += 1) {
    const char = src[i]
    if (char === '(') depth += 1
    else if (char === ')') {
      depth -= 1
      if (depth === 0) return i
    } else if (/\s/.test(char)) return -1
  }
  return -1
}

const toLink = (
  text: RichInline[],
  target: string
): RichLinkNode | undefined => {
  const safe = sanitizeHref(target)
  const children = text.filter(
    (node): node is RichTextNode => node.type === 'text'
  )
  if (!safe || children.every((node) => node.value.trim() === ''))
    return undefined
  return { type: 'link', href: safe.href, internal: safe.internal, children }
}

/**
 * Parses the inline syntax of one paragraph.
 *
 * @param src - Paragraph text; `\n` becomes a break
 * @param marks - Marks inherited from the enclosing node
 * @param depth - Current nesting depth
 * @param inLink - Inside link text, where links and breaks are not allowed
 */
export const parseInline = (
  src: string,
  marks: Marks = {},
  depth = 0,
  inLink = false
): RichInline[] => {
  const out: RichInline[] = []
  const closers = indexClosers(src)
  const brackets = indexBrackets(src)
  const cursor = { '**': 0, '*': 0, _: 0 }
  let spoilerOpen = true
  let buffer = ''
  const flush = () => {
    if (buffer !== '') out.push(textNode(buffer, marks))
    buffer = ''
  }
  /** First closer of `delimiter` at or after `min`. */
  const closer = (delimiter: keyof typeof cursor, min: number): number => {
    const list = closers[delimiter]
    while (cursor[delimiter] < list.length && list[cursor[delimiter]] < min)
      cursor[delimiter] += 1
    return list[cursor[delimiter]] ?? -1
  }
  const nested = (slice: string, extra: Marks, link = inLink) =>
    parseInline(slice, { ...marks, ...extra }, depth + 1, link)

  let i = 0
  while (i < src.length) {
    const char = src[i]
    const next = src[i + 1]
    if (char === '\n') {
      flush()
      out.push(inLink ? textNode(' ', marks) : { type: 'break' })
      i += 1
      continue
    }
    if (depth < RICH_TEXT_MAX_DEPTH) {
      if (char === '*' && next === '*') {
        const end = isSpace(src[i + 2]) ? -1 : closer('**', i + 3)
        if (end > 0) {
          flush()
          out.push(...nested(src.slice(i + 2, end), { bold: true }))
          i = end + 2
        } else {
          buffer += '**'
          i += 2
        }
        continue
      }
      if (
        (char === '*' && !isSpace(next) && src[i - 1] !== '*') ||
        (char === '_' && !isSpace(next) && !isWord(src[i - 1]))
      ) {
        const end = closer(char, i + 2)
        if (end > 0) {
          flush()
          out.push(...nested(src.slice(i + 1, end), { italic: true }))
          i = end + 1
          continue
        }
      }
      if (char === '~' && next === '!' && spoilerOpen) {
        const end = src.indexOf('!~', i + 2)
        if (end >= 0) {
          i = end + 2
          continue
        }
        spoilerOpen = false
      }
      if (char === '[' && !inLink) {
        const close = brackets.get(i)
        if (close !== undefined && src[close + 1] === '(') {
          const targetEnd = findTargetEnd(src, close + 1)
          const link =
            targetEnd > 0
              ? toLink(
                  nested(src.slice(i + 1, close), {}, true),
                  src.slice(close + 2, targetEnd)
                )
              : undefined
          if (link) {
            flush()
            out.push(link)
            i = targetEnd + 1
            continue
          }
        }
      }
    }
    buffer += char
    i += 1
  }
  flush()
  return mergeText(out)
}
