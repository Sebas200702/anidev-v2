import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { anime4kNotice } from '@scripts/client-build/anime4k-notice.mjs'
import { clientOnly } from '@scripts/client-build/client-only.mjs'
import { describe, expect, it } from 'vitest'
import { parseHooks } from '@player/filters/anime4k'
import { hookToWgsl } from '@player/filters/anime4k/wgsl'

const dir = join(process.cwd(), 'src/domains/player/filters/anime4k/vendor')
const files = readdirSync(dir).filter((name) => name.endsWith('.glsl'))
const plugin = anime4kNotice()

/** Evaluates the module the plugin emits, with its notice import resolved. */
const shipped = (file: string) => {
  const code = plugin.load(`${join(dir, file)}?raw`) as string
  const noticeId = plugin.resolveId(/from "([^"]+)"/.exec(code)?.[1] ?? '')
  const notice = JSON.parse(
    (plugin.load(noticeId as string) as string).slice('export default '.length)
  )
  const body = JSON.parse(code.slice(code.indexOf(' + ') + 3))
  return { notice: notice as string, text: `${notice}${body}` }
}

/** `0.5` and `.5` are the same number; spacing does not matter either. */
const bare = (code: string) =>
  code.replace(/\b0\.(?=\d)/g, '.').replace(/\s+/g, '')

/** What the player runs: the directives of each pass and its WGSL. */
const passes = (text: string) =>
  parseHooks(text).map((hook) => ({
    ...hook,
    body: bare(hook.body),
    wgsl: bare(hookToWgsl(hook)),
  }))

describe('anime4kNotice', () => {
  it.each(files)('%s ships the vendored code minus its padding', (file) => {
    const original = readFileSync(join(dir, file), 'utf8')
    const { notice, text } = shipped(file)

    expect(text.length).toBeLessThan(original.length)
    expect(original.startsWith(notice)).toBe(true)
    expect(bare(text)).toBe(bare(original))
    expect(passes(text)).toEqual(passes(original))
    expect(notice).toContain('MIT License')
    expect(notice).toContain('THE SOFTWARE IS PROVIDED "AS IS"')
  })

  it('shares one notice module between all the shaders', () => {
    expect(new Set(files.map((file) => shipped(file).notice)).size).toBe(1)
  })

  it('can be restricted to the client build', () => {
    const applies = (name: string) =>
      clientOnly(plugin).applyToEnvironment({ name })

    expect(['client', 'ssr', 'prerender'].map(applies)).toEqual([
      true,
      false,
      false,
    ])
  })

  it('leaves other modules to Vite', () => {
    expect(plugin.load('/src/other.glsl?raw')).toBeNull()
    expect(plugin.load(join(dir, files[0]))).toBeNull()
    expect(plugin.resolveId('react')).toBeNull()
  })
})
