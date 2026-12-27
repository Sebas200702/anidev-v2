/**
 * The pages of one story, by number. The model never names a URL, and it is
 * the only tool it has.
 *
 * @module domains/ai/tools/read-source/tool
 */
import { z } from 'zod'
import {
  type CatalogEntry,
  catalogEntryLines,
  catalogEntrySchema,
} from '@ai/tools/catalog-entry'
import { defineTool } from '@ai/tools/define-tool'

/** A page already mapped: visible text only, in numbered paragraphs. */
export interface SourcePage {
  number: number
  /** `animenewsnetwork` */
  outlet: string
  sourceName: string
  /** `2026-12-25`, or empty. */
  date: string
  /** The headline first. `P1` is the first one. */
  paragraphs: string[]
}

const pageSchema = z.object({
  number: z.number(),
  outlet: z.string(),
  date: z.string(),
  paragraphs: z.array(z.string()),
})

export const pageLines = ({
  number,
  outlet,
  date,
  paragraphs,
}: z.output<typeof pageSchema>) => [
  `S${number} ${outlet} ${date}`.trim(),
  ...paragraphs.map((text, index) => `P${index + 1} ${text}`),
]

/** @param entry - The story's linked entry; the model cannot ask for others */
export const readSourceTool = (
  pages: readonly SourcePage[],
  entry: CatalogEntry | null
) => {
  const last = Math.max(1, pages.length)
  return defineTool({
    name: 'read_source',
    description:
      'The paragraphs of the sources with these numbers, and what our catalog already knows of the work.',
    inputSchema: z.strictObject({
      sources: z.array(z.number().int().min(1).max(last)).min(1).max(last),
    }),
    outputSchema: z.object({
      pages: z.array(pageSchema),
      entry: catalogEntrySchema.nullable(),
    }),
    toLines: ({ pages: shown, entry: known }) => [
      ...shown.flatMap(pageLines),
      ...(known ? catalogEntryLines(known) : []),
    ],
    run: async ({ sources }) => ({
      pages: pages.filter(({ number }) => sources.includes(number)),
      entry,
    }),
  })
}
