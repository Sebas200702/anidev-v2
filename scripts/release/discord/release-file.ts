/**
 * Reads the JSON written by `gh release view`.
 *
 * @module release/discord/release-file
 */
import { readFileSync } from 'node:fs'
import { z } from 'zod'
import type { Release } from '@scripts/release/discord/types'

const schema = z.object({
  tagName: z.string().regex(/^v\d+\.\d+\.\d+$/),
  body: z.string(),
  url: z.url(),
  publishedAt: z.iso.datetime(),
})

/** The release in `path`; throws when a field is missing or malformed. */
export const readRelease = (path: string): Release =>
  schema.parse(JSON.parse(readFileSync(path, 'utf8')))
