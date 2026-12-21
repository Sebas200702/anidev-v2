/** AniList media-list fixtures shared by the AniList client tests. */
export const entry = (overrides: Record<string, unknown> = {}) => ({
  status: 'CURRENT',
  score: 8.5,
  progress: 12,
  updatedAt: 1_700_000_000,
  media: { idMal: 1 },
  ...overrides,
})

export const reply = (lists: unknown[], status = 200) =>
  new Response(JSON.stringify({ data: { MediaListCollection: { lists } } }), {
    status,
    headers: { 'content-type': 'application/json' },
  })
