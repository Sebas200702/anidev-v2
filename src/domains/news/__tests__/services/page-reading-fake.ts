/** The memory of the reader, in place of Dragonfly. */
import type { PageReading } from '@news/cache/page-reading'

const stored = new Map<string, PageReading>()

export const forget = () => stored.clear()
export const pageReading = {
  get: async (urls: string[]) => stored.get(urls.join()) ?? null,
  set: async (urls: string[], reading: PageReading) => {
    stored.set(urls.join(), structuredClone(reading))
  },
}
