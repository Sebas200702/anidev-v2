import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const src = join(process.cwd(), 'src')

/** Drawings that are not UI icons: logos, subtitle rendering, the logo mask. */
const NOT_ICONS = [
  'shared/components/logos/',
  'shared/components/icon/util.ts',
  'domains/player/utils/subtitle-cues/',
  'domains/seo/',
  'styles/initials.css',
]

const ROUNDED = /stroke-?line(?:cap|join)['"]?\s*[=:,]\s*['"{]*round/i

const roundedFiles = () =>
  readdirSync(src, { recursive: true, encoding: 'utf8' })
    .map((file) => file.replaceAll('\\', '/'))
    .filter(
      (file) =>
        /\.(astro|tsx?|css)$/.test(file) &&
        !file.includes('__tests__') &&
        !NOT_ICONS.some((skip) => file.startsWith(skip)) &&
        ROUNDED.test(readFileSync(join(src, file), 'utf8'))
    )

describe('hand-written icons', () => {
  it('are cut square, like the Tabler set', () => {
    expect(roundedFiles()).toEqual([])
  })
})
