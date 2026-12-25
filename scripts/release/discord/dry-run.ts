/**
 * Writes what would be sent.
 *
 * @module release/discord/dry-run
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Announcement } from '@scripts/release/discord/sender'

/** `<dir>/<name>.png` and `<dir>/<name>.json`. */
export const writeDryRun = (
  dir: string,
  { payload, file, filename }: Announcement
): void => {
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, filename), file)
  writeFileSync(
    join(dir, filename.replace(/\.png$/, '.json')),
    `${JSON.stringify(payload, null, 2)}\n`
  )
}
