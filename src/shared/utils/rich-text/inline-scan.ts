/**
 * Scanning helpers for the inline parser: delimiter and bracket indexes, text
 * node building and the parse context.
 *
 * @module shared/utils/rich-text/inline-scan
 */
import { RICH_TEXT_MAX_HREF_LENGTH } from './constants'
import { sanitizeHref } from './href'
import type { RichInline, RichLinkNode, RichTextNode } from './types'

export interface Marks {
  bold?: true
  italic?: true
}

export const isSpace = (char: string | undefined): boolean =>
  char === undefined || /\s/.test(char)
export const isWord = (char: string | undefined): boolean =>
  char !== undefined && /[\p{L}\p{N}]/u.test(char)

export const textNode = (value: string, marks: Marks): RichTextNode => ({
  type: 'text',
  value,
  ...(marks.bold && { bold: true as const }),
  ...(marks.italic && { italic: true as const }),
})

/** Joins neighbouring text nodes with the same marks. */
export const mergeText = (nodes: RichInline[]): RichInline[] => {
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
export const indexClosers = (src: string) => {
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
export const indexBrackets = (src: string): Map<number, number> => {
  const pairs = new Map<number, number>()
  const open: number[] = []
  for (let i = 0; i < src.length; i += 1) {
    if (src[i] === '[') open.push(i)
    else if (src[i] === ']' && open.length > 0) pairs.set(open.pop() ?? 0, i)
  }
  return pairs
}

/** End of the `(target)` group starting at `from` (the `(`), or -1. */
export const findTargetEnd = (src: string, from: number): number => {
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

export const toLink = (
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

export type Delimiter = '**' | '*' | '_'

/** Recursive inline parser, injected so the rules do not import it back. */
export type ParseInline = (
  src: string,
  marks?: Marks,
  depth?: number,
  inLink?: boolean
) => RichInline[]

export interface ParseCtx {
  parse: ParseInline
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

export const flushText = (ctx: ParseCtx): void => {
  if (ctx.buffer !== '') ctx.out.push(textNode(ctx.buffer, ctx.marks))
  ctx.buffer = ''
}

/** First closer of `delimiter` at or after `min`. */
export const nextCloser = (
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
