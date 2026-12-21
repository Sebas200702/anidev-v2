/** MyAnimeList list fixtures shared by the MAL client tests. */
export const BASE = 'https://api.myanimelist.net/v2'

export const item = (id: number, overrides: Record<string, unknown> = {}) => ({
  node: { id, title: `Anime ${id}` },
  list_status: {
    status: 'watching',
    score: 7,
    num_episodes_watched: 3,
    updated_at: '2026-01-02T03:04:05+00:00',
    ...overrides,
  },
})

export const page = (data: unknown[], next?: string) =>
  new Response(JSON.stringify({ data, paging: next ? { next } : {} }), {
    status: 200,
  })
