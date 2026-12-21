import type { makeItem } from './queue'

/** A trailer: the one kind with no page of its own. */
export const trailerItem = (uid: string) =>
  ({
    uid,
    kind: 'trailer' as const,
    resourceId: `trailer:${uid}`,
    title: 'Trailer',
    transition: { crossfadeSeconds: 0, autoAdvance: false },
    payload: { videoId: 'x' },
  }) as unknown as ReturnType<typeof makeItem>

/** An episode queue item of anime `malId`. */
export const episode = (malId: number, number: number) => ({
  uid: `ep:${malId}:${number}`,
  kind: 'episode' as const,
  resourceId: `episode:${malId}:${number}`,
  title: `Episode ${number}`,
  transition: { crossfadeSeconds: 0, autoAdvance: true },
  payload: { malId, episodeId: '', number },
})
