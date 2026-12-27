/**
 * @module scripts/news/worker/settings
 */
const positive = (raw: string | undefined, fallback: number) => {
  const value = Number(raw)
  return Number.isInteger(value) && value > 0 ? value : fallback
}

export const readSettings = (env: {
  NEWS_WORKER_INTERVAL_MINUTES?: string
  NEWS_WORKER_LIMIT?: string
}) => ({
  intervalMs:
    Math.max(5, positive(env.NEWS_WORKER_INTERVAL_MINUTES, 30)) * 60_000,
  limit: positive(env.NEWS_WORKER_LIMIT, 5),
})
