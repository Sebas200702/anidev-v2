/**
 * @module server/__tests__/precompress
 */
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { brotliDecompressSync, gunzipSync } from 'node:zlib'
import { afterAll, describe, expect, it } from 'vitest'
import { precompress } from '@scripts/client-build/precompress'

const root = mkdtempSync(join(tmpdir(), 'precompress-'))
const text = 'const anidev = 1\n'.repeat(200)
mkdirSync(join(root, '_astro'))
writeFileSync(join(root, '_astro', 'a.js'), text)
writeFileSync(join(root, 'small.svg'), '<svg/>')
writeFileSync(join(root, 'photo.png'), text)

afterAll(() => rmSync(root, { recursive: true, force: true }))

describe('precompress', () => {
  it('writes br and gzip siblings of the text files worth it', async () => {
    expect(await precompress(root)).toBe(1)
    const file = join(root, '_astro', 'a.js')
    expect(brotliDecompressSync(readFileSync(`${file}.br`)).toString()).toBe(
      text
    )
    expect(gunzipSync(readFileSync(`${file}.gz`)).toString()).toBe(text)
    for (const name of ['small.svg.br', 'photo.png.br'])
      expect(existsSync(join(root, name)), name).toBe(false)
  })
})
