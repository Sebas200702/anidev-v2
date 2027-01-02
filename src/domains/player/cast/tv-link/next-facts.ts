/**
 * The catalog facts of the queued item, for the TV's "Up next" screen. The
 * queue knows only its names, so the rest is read once and remembered.
 *
 * @module domains/player/cast/tv-link/next-facts
 */
import type { TvNextDetail } from '@player/cast/protocol'
import type { MediaItem } from '@player/types'

interface Catalog {
  score?: number | null
  year?: number | null
  genres?: { name: string }[]
  synopsis?: string | null
}

const known = new Map<string, TvNextDetail>()
const listeners = new Set<() => void>()

export const watchNextFacts = (listener: () => void) => {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

const read = async <T>(fetchImpl: typeof fetch, url: string) => {
  try {
    const response = await fetchImpl(url)
    if (!response.ok) return undefined
    return ((await response.json()) as { data?: T }).data
  } catch {
    return undefined
  }
}

const partsOf = (item: MediaItem) => {
  if (item.kind === 'episode')
    return [`Episode ${item.payload.number}`, item.subtitle]
  if (item.kind !== 'music') return [item.subtitle]
  const { themeLabel, animeTitle } = item.payload
  return [themeLabel, item.subtitle, animeTitle]
}

const lineOf = (item: MediaItem) =>
  partsOf(item).filter(Boolean).join(' · ').slice(0, 200)

const animeOf = (item: MediaItem) => {
  if (item.kind === 'episode') return item.payload.malId
  return item.kind === 'music' ? item.payload.animeId : undefined
}

/** Which catalog entry describes the item: its anime or its manga. */
const sourceOf = (item: MediaItem) => {
  if (item.kind === 'manga') return ['manga', item.payload.mangaId] as const
  const id = animeOf(item)
  return id ? (['anime', id] as const) : undefined
}

const load = async (
  item: MediaItem,
  basic: TvNextDetail,
  fetchImpl: typeof fetch
) => {
  const source = sourceOf(item)
  if (!source) return
  const [kind, id] = source
  const base = `/api/${kind}/${id}`
  const [facts, logos] = await Promise.all([
    read<Catalog>(fetchImpl, `${base}/full`),
    kind === 'anime'
      ? read<{ url: string }[]>(
          fetchImpl,
          `${base}/media?type=clearlogo&limit=1`
        )
      : undefined,
  ])
  if (!facts) return
  const genres = (facts.genres ?? []).slice(0, 2).map(({ name }) => name)
  const words = [facts.year, genres.join(', ')].filter(Boolean).join(' · ')
  known.set(item.uid, {
    ...basic,
    score: facts.score ?? undefined,
    facts: words.slice(0, 200) || undefined,
    synopsis: facts.synopsis?.slice(0, 600) || undefined,
    logoUrl: logos?.[0]?.url,
    posterUrl: `/media/${kind}/${id}/poster/large`,
  })
  for (const listener of listeners) listener()
}

export const nextDetail = (
  item: MediaItem,
  fetchImpl: typeof fetch = fetch
): TvNextDetail => {
  const found = known.get(item.uid)
  if (found) return found
  const basic = { line: lineOf(item) }
  known.set(item.uid, basic)
  void load(item, basic, fetchImpl)
  return basic
}
