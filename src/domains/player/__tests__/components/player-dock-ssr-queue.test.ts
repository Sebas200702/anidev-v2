/**
 * PlayerDock caps its server-rendered queue; MediaShell owns the full queue.
 *
 * @module domains/player/__tests__/components/player-dock-ssr-queue
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'

const source = readFileSync(
  join(
    process.cwd(),
    'src/domains/player/components/player-dock/player-dock.astro'
  ),
  'utf8'
)

it('declares a 10-row SSR queue cap', () => {
  expect(source).toMatch(/const SSR_QUEUE_ROWS = 10\b/)
})

it('applies the cap to the seed items of the static column', () => {
  expect(source).toMatch(
    /getPageSeedItems\(item, upcoming, upcomingItems\)\.slice\(\s*0,\s*SSR_QUEUE_ROWS\s*\)/
  )
})
