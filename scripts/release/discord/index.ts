/**
 * @module release/discord
 * CLI: `bun scripts/release/discord/index.ts --release <file>
 * [--dry-run --out <dir>]`.
 */
import { setTimeout as sleep } from 'node:timers/promises'
import { run } from '@scripts/release/discord/run'

process.exit(
  await run(process.argv.slice(2), process.env, {
    fetch,
    sleep,
    log: (line) => console.log(line),
  })
)
