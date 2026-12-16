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
    const last = merged.at(-1)
    if (
      node.type === 'text' &&
      last?.type === 'text' &&
      Boolean(node.bold) === Boolean(last.bold) &&
      Boolean(node.italic) === Boolean(last.italic)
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

type Delimiter = '**' | '*' | '_'

interface ParseCtx {
  src: string
  marks: Marks
  depth: number
  inLink: boolean
  closers: Record<Delimiter, number[]>
  brackets: Map<number, number>
  cursor: Record<Delimiter, number>
  spoilerOpen: boolean
  out: RichInline[]
  buffer: string
}

const flushText = (ctx: ParseCtx): void => {
  if (ctx.buffer !== '') ctx.out.push(textNode(ctx.buffer, ctx.marks))
  ctx.buffer = ''
}

/** First closer of `delimiter` at or after `min`. */
const nextCloser = (
  ctx: ParseCtx,
  delimiter: Delimiter,
  min: number
): number => {
  const list = ctx.closers[delimiter]
  while (
    ctx.cursor[delimiter] < list.length &&
    list[ctx.cursor[delimiter]] < min
  ) {
    ctx.cursor[delimiter] += 1
  }
  return list[ctx.cursor[delimiter]] ?? -1
}

const tryParseBold = (ctx: ParseCtx, i: number): number | undefined => {
  if (ctx.src[i] !== '*' || ctx.src[i + 1] !== '*') return undefined
  const end = isSpace(ctx.src[i + 2]) ? -1 : nextCloser(ctx, '**', i + 3)
  if (end > 0) {
    flushText(ctx)
    ctx.out.push(
      ...parseInline(
        ctx.src.slice(i + 2, end),
        { ...ctx.marks, bold: true },
        ctx.depth + 1,
        ctx.inLink
      )
    )
    return end + 2
  }
  ctx.buffer += '**'
  return i + 2
}

const tryParseItalic = (ctx: ParseCtx, i: number): number | undefined => {
  const char = ctx.src[i]
  const next = ctx.src[i + 1]
  const prev = ctx.src[i - 1]
  const isStar = char === '*' && !isSpace(next) && prev !== '*'
  const isUnder = char === '_' && !isSpace(next) && !isWord(prev)
  if (!isStar && !isUnder) return undefined
  const end = nextCloser(ctx, char as '*' | '_', i + 2)
  if (end <= 0) return undefined
  flushText(ctx)
  ctx.out.push(
    ...parseInline(
      ctx.src.slice(i + 1, end),
      { ...ctx.marks, italic: true },
      ctx.depth + 1,
      ctx.inLink
    )
  )
  return end + 1
}

const tryParseSpoiler = (ctx: ParseCtx, i: number): number | undefined => {
  if (ctx.src[i] !== '~' || ctx.src[i + 1] !== '!' || !ctx.spoilerOpen) {
    return undefined
  }
  const end = ctx.src.indexOf('!~', i + 2)
  if (end >= 0) return end + 2
  ctx.spoilerOpen = false
  return undefined
}

const tryParseLink = (ctx: ParseCtx, i: number): number | undefined => {
  if (ctx.src[i] !== '[' || ctx.inLink) return undefined
  const close = ctx.brackets.get(i)
  if (close === undefined || ctx.src[close + 1] !== '(') return undefined
  const targetEnd = findTargetEnd(ctx.src, close + 1)
  if (targetEnd <= 0) return undefined
  const link = toLink(
    parseInline(
      ctx.src.slice(i + 1, close),
      { ...ctx.marks },
      ctx.depth + 1,
      true
    ),
    ctx.src.slice(close + 2, targetEnd)
  )
  if (!link) return undefined
  flushText(ctx)
  ctx.out.push(link)
  return targetEnd + 1
}

const stepInline = (ctx: ParseCtx, i: number): number => {
  if (ctx.src[i] === '\n') {
    flushText(ctx)
    ctx.out.push(ctx.inLink ? textNode(' ', ctx.marks) : { type: 'break' })
    return i + 1
  }
  if (ctx.depth < RICH_TEXT_MAX_DEPTH) {
    const next =
      tryParseBold(ctx, i) ??
      tryParseItalic(ctx, i) ??
      tryParseSpoiler(ctx, i) ??
      tryParseLink(ctx, i)
    if (next !== undefined) return next
  }
  ctx.buffer += ctx.src[i]
  return i + 1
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
  const ctx: ParseCtx = {
    src,
    marks,
    depth,
    inLink,
    closers: indexClosers(src),
    brackets: indexBrackets(src),
    cursor: { '**': 0, '*': 0, _: 0 },
    spoilerOpen: true,
    out: [],
    buffer: '',
  }
  let i = 0
  while (i < src.length) {
    i = stepInline(ctx, i)
  }
  flushText(ctx)
  return mergeText(ctx.out)
}
