import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { PIXEL_EMBLEMS } from '@components/pixel-emblem/constants'
import { SCENE_FILES } from '@components/pixel-scene/scene-files'
import { buildThemeTokens, DEFAULT_THEME } from '@utils/theme'

const root = 'src/shared/components'
const sprite = readFileSync(`${root}/pixel-emblem/sprite.svg`, 'utf8')
const art = `${root}/pixel-scene/art`
const scenes = readdirSync(art).map((file) =>
  readFileSync(`${art}/${file}`, 'utf8')
)

describe('pixel art', () => {
  it('draws every emblem name from one symbol of the sprite', () => {
    const symbols = [...sprite.matchAll(/<symbol id="emb-([\w-]+)"/g)]

    expect(symbols.map((match) => match[1])).toEqual([...PIXEL_EMBLEMS])
  })

  it('takes every colour from a token, never a literal', () => {
    for (const svg of [sprite, ...scenes]) {
      expect(svg).not.toMatch(/(fill|stroke)\s*[:=]\s*"?#[0-9a-f]{3}/i)
    }
  })

  it('hides every scene from assistive technology', () => {
    for (const svg of scenes) {
      expect(svg.startsWith('<svg')).toBe(true)
      expect(svg).toContain('aria-hidden="true"')
    }
  })

  it('gives each external scene what `<use>` needs to draw it alone', () => {
    const css = readFileSync('src/styles/pixel-art.css', 'utf8')

    for (const name of Object.keys(SCENE_FILES)) {
      const svg = readFileSync(`${art}/${name}.svg`, 'utf8')

      expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"')
      expect(svg).toContain(`id="px-${name}"`)
      // Firefox drops a `<style>` in a `<use>` tree: each path binds itself.
      for (const [, tone, style] of svg.matchAll(
        /class="c-(\w+)"( style="[^"]*")?/g
      )) {
        expect(style).toBe(` style="fill:var(--px-${tone})"`)
        expect(css).toContain(`--px-${tone}:`)
        expect(css).toContain(`fill: var(--px-${tone});`)
      }
    }
  })

  it('reads only brand tokens a theme overrides, so scenes follow it', () => {
    const css = readFileSync('src/styles/pixel-art.css', 'utf8')
    const read = [...css.matchAll(/var\((--(?:color-)?brand-\d+)\)/g)]

    expect(read.length).toBeGreaterThan(0)
    for (const scheme of ['dark', 'light'] as const) {
      const overridden = Object.keys(buildThemeTokens(DEFAULT_THEME, scheme))

      for (const [, token] of read) expect(overridden).toContain(token)
    }
  })
})
