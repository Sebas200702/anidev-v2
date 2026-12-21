/**
 * Fetch-once loader of the dossier's lazy panels.
 *
 * @module domains/search/components/home-dossier/panel-loader
 * @remarks
 * Keeps every fetched panel (a re-click never refetches) and shares one
 * in-flight request between a hover prefetch and the click that follows it.
 * A failed request is not kept, so the next attempt tries again.
 */

/** Loads panel HTML by URL; resolves `undefined` when the request failed. */
export type PanelLoader = (href: string) => Promise<string | undefined>

/** Builds a {@link PanelLoader} with its own cache. */
export const createPanelLoader = (): PanelLoader => {
  const done = new Map<string, string>()
  const pending = new Map<string, Promise<string | undefined>>()

  const request = async (href: string): Promise<string | undefined> => {
    try {
      const response = await fetch(href, { headers: { accept: 'text/html' } })
      if (!response.ok) return undefined
      const html = await response.text()
      done.set(href, html)
      return html
    } catch {
      return undefined
    }
  }

  return (href) => {
    const cached = done.get(href)
    if (cached !== undefined) return Promise.resolve(cached)
    const inflight = pending.get(href)
    if (inflight) return inflight
    const started = request(href).finally(() => pending.delete(href))
    pending.set(href, started)
    return started
  }
}
