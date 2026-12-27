/**
 * What our catalog holds about the work of a story and its other seasons, as
 * `read_source` shows it below the pages.
 *
 * @module domains/ai/tools/catalog-entry/tool
 * @remarks Not a tool of its own: a third step does not fit in the tokens a
 *   minute of the provider that reads best, and the model skipped it.
 */
import { z } from 'zod'

const text = z.string()

export const catalogEntrySchema = z.object({
  title: text,
  format: text.nullable(),
  status: text,
  studio: z.array(text),
  /** `Title, 2025-04-05, 12 episodes` */
  seasons: z.array(text),
  upcoming: text.nullable(),
  staff: z.array(text),
  cast: z.array(text),
})
export type CatalogEntry = z.output<typeof catalogEntrySchema>

/** Empty fields are left out. */
export const catalogEntryLines = (entry: CatalogEntry): string[] =>
  Object.entries(entry).flatMap(([key, value]) => {
    const shown = Array.isArray(value) ? value.join('; ') : value
    return shown ? [`C ${key}: ${shown}`] : []
  })
