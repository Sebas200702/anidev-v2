/**
 * Writes brotli 11 and gzip siblings of the text files of `dist/client`.
 *
 * @module scripts/client-build/precompress
 * @remarks Run after `astro build`; `server/precompressed.ts` serves them.
 * Images and fonts are compressed already and are skipped.
 */
import { readFile, readdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { brotliCompress, constants, gzip } from 'node:zlib'

const TEXT_FILE = /\.(js|mjs|css|svg|json|webmanifest|txt|xml)$/
/** Smaller files fit one packet either way. */
const MIN_BYTES = 1024

const br = promisify(brotliCompress)
const gz = promisify(gzip)

const compressFile = async (path: string): Promise<boolean> => {
  const plain = await readFile(path)
  if (plain.length <= MIN_BYTES) return false
  await Promise.all([
    br(plain, {
      params: {
        [constants.BROTLI_PARAM_QUALITY]: constants.BROTLI_MAX_QUALITY,
        [constants.BROTLI_PARAM_SIZE_HINT]: plain.length,
      },
    }).then((body) => writeFile(`${path}.br`, body)),
    gz(plain, { level: 9 }).then((body) => writeFile(`${path}.gz`, body)),
  ])
  return true
}

/**
 * @param root - Folder to walk
 * @returns How many files got siblings
 */
export const precompress = async (root: string): Promise<number> => {
  const entries = await readdir(root, { recursive: true, withFileTypes: true })
  const files = entries
    .filter((entry) => entry.isFile() && TEXT_FILE.test(entry.name))
    .map((entry) => join(entry.parentPath, entry.name))
  const written = await Promise.all(files.map(compressFile))
  return written.filter(Boolean).length
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL('../../dist/client', import.meta.url))
  const count = await precompress(root)
  process.stdout.write(`[precompress] ${count} files\n`)
}
