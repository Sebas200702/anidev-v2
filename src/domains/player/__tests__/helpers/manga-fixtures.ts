import type { MangaItem } from '@player/types'

/** Manga queue item over the fixture source. */
export const fixtureMangaItem = (
  title: string,
  chapterId: string,
  language: string
): MangaItem => ({
  uid: 'u1',
  resourceId: `manga:${chapterId}`,
  kind: 'manga',
  title,
  transition: { crossfadeSeconds: 0, autoAdvance: false },
  payload: { sourceId: 'fixture', mangaId: '1', chapterId, language },
})

/** In-memory `Storage` with read and write only. */
export const memoryStorage = (): Storage => {
  const map = new Map<string, string>()
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => void map.set(key, value),
  } as Storage
}
