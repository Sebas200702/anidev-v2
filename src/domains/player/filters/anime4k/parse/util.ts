/**
 * Parser of the mpv user shader format used by Anime4K.
 *
 * @module domains/player/filters/anime4k/parse/util
 */
import type { HookPass, TextureSize } from '../types'

const DIRECTIVE = /^\/\/!(\w+)\s*(.*)$/

/**
 * Splits a shader file into passes, one per `//!DESC` block.
 *
 * @remarks Text before the first `//!DESC` (the licence) is dropped.
 */
export function parseHooks(text: string): HookPass[] {
  const hooks: HookPass[] = []
  let current: HookPass | null = null
  let body: string[] = []
  const close = () => {
    if (current) hooks.push({ ...current, body: body.join('\n').trim() })
    body = []
  }
  for (const line of text.split(/\r?\n/)) {
    const match = DIRECTIVE.exec(line)
    if (!match) {
      if (current) body.push(line)
      continue
    }
    const [, key, value] = match
    if (key === 'DESC') {
      close()
      current = {
        desc: value.trim(),
        binds: [],
        save: '',
        width: '',
        height: '',
        when: null,
        body: '',
      }
    } else if (current) {
      if (key === 'BIND') current.binds.push(value.trim())
      else if (key === 'SAVE') current.save = value.trim()
      else if (key === 'WIDTH') current.width = value.trim()
      else if (key === 'HEIGHT') current.height = value.trim()
      else if (key === 'WHEN') current.when = value.trim()
    }
  }
  close()
  return hooks
}

const NAME_SIZE = /^(\w+)\.([wh])$/

/**
 * Evaluates an RPN expression such as `conv2d_tf.w 2 *`.
 *
 * @param sizes Texture sizes by name (`MAIN`, `OUTPUT`, saved textures).
 * @returns The value; comparisons give 1 or 0 and `*` doubles as AND.
 */
export function evalExpression(
  expression: string,
  sizes: Record<string, TextureSize>
): number {
  const stack: number[] = []
  for (const token of expression.split(/\s+/).filter(Boolean)) {
    const named = NAME_SIZE.exec(token)
    if (named) {
      const size = sizes[named[1]]
      if (!size) throw new Error(`unknown texture in expression: ${token}`)
      stack.push(named[2] === 'w' ? size.width : size.height)
    } else if (/^-?\d+(\.\d+)?$/.test(token)) {
      stack.push(Number(token))
    } else if (['+', '-', '*', '/', '>', '<'].includes(token)) {
      const b = stack.pop()
      const a = stack.pop()
      if (a === undefined || b === undefined) {
        throw new Error(`malformed expression: ${expression}`)
      }
      if (token === '+') stack.push(a + b)
      else if (token === '-') stack.push(a - b)
      else if (token === '*') stack.push(a * b)
      else if (token === '/') stack.push(a / b)
      else if (token === '>') stack.push(a > b ? 1 : 0)
      else stack.push(a < b ? 1 : 0)
    } else {
      throw new Error(`unsupported token in expression: ${token}`)
    }
  }
  const [value] = stack
  if (stack.length !== 1) throw new Error(`malformed expression: ${expression}`)
  return value
}
