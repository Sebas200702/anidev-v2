/**
 * Shares the texture reads of a CNN layer between its two ReLU halves.
 *
 * @module domains/player/filters/anime4k/taps/util
 * @remarks
 * The original shaders read every tap twice: `go_0` keeps the positive part
 * of a texel and `go_1` the negative one. Reading each texel once into a
 * local gives the same result with half the fetches.
 */
import type { HookPass } from '@player/filters/anime4k/types'

/** `#define go_0(x, y) (max((T_texOff(vec2(x, y))), 0.0))` and its variants. */
const ACCESSOR =
  /^#define (\w+)(\([^)]*\))? \((max\()?(-)?\(?(\w+)_tex(Off)?\(.*\)\s*$/

interface Accessor {
  texture: string
  isOffset: boolean
  /** `''` reads the raw texel, otherwise the sign of the ReLU half. */
  relu: '' | '+' | '-'
}

const readAccessor = (line: string): [string, Accessor] | null => {
  const match = ACCESSOR.exec(line)
  if (!match) return null
  const [, name, , max, minus, texture, offset] = match
  const sign = minus ? '-' : '+'
  return [name, { texture, isOffset: Boolean(offset), relu: max ? sign : '' }]
}

/**
 * Rewrites the body so each texel is read once; `relu(vec4)` must exist in
 * the final shader. Bodies without accessors are returned unchanged.
 */
export function hoistTaps(hook: HookPass): string {
  const accessors = new Map<string, Accessor>()
  const kept: string[] = []
  for (const line of hook.body.split('\n')) {
    const found = readAccessor(line)
    if (found) accessors.set(...found)
    else kept.push(line)
  }
  if (accessors.size === 0) return hook.body
  const reads = new Map<string, string>()
  const body = kept
    .join('\n')
    .replace(/\b(go?_\d+)\b(?:\(([^)]*)\))?/g, (text, name, offset) => {
      const accessor = accessors.get(name)
      if (!accessor) return text
      const { texture, isOffset, relu } = accessor
      const read = isOffset
        ? `${texture}_texOff(vec2(${offset}))`
        : `${texture}_tex(${texture}_pos)`
      const local = reads.get(read) ?? `t${reads.size}`
      reads.set(read, local)
      if (relu === '') return local
      return `relu(${relu === '-' ? '-' : ''}${local})`
    })
  const locals = [...reads].map(([read, name]) => `    vec4 ${name} = ${read};`)
  return body.replace('vec4 hook() {', ['vec4 hook() {', ...locals].join('\n'))
}
