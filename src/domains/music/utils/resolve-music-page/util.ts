/**
 * @module domains/music/utils/resolve-music-page/util
 * @remarks Turns the route params of `/music/:id/:slug` into what the page
 * does: render, redirect to the canonical URL, answer 404, or show the
 * unavailable page. Keeps the route file free of branching.
 */
import { musicPageService } from '@music/services/music-page'
import type { MusicPageData } from '@music/mappers/music-page'
import { InfraError } from '@shared/errors/app-error'
import { INT32_MAX } from '@shared/schemas/constants'

/** What the song page route should do. */
export type MusicPageResolution =
  | { kind: 'ok'; page: MusicPageData; isStale: boolean }
  | { kind: 'redirect'; location: string }
  | { kind: 'not-found' }
  | { kind: 'degraded' }

/** Route inputs of the song page. */
export interface ResolveMusicPageInput {
  id: string | undefined
  slug: string | undefined
  /** Signed-in user id, or `null`. */
  viewerId: string | null
}

const parseMusicId = (raw: string | undefined): number | undefined => {
  if (!raw || !/^\d+$/.test(raw)) return undefined
  const id = Number(raw)
  return id >= 1 && id <= INT32_MAX ? id : undefined
}

/**
 * Resolves a song page request.
 *
 * @remarks Only the id picks the song; a stale or missing slug redirects
 * (301) to the canonical `/music/:id/:slug`. Infrastructure failure is
 * `degraded`; anything else that fails is a 404.
 * @example
 * ```typescript
 * const resolution = await resolveMusicPage({ id: '7', slug: 'tank', viewerId: null })
 * ```
 */
export const resolveMusicPage = async ({
  id: rawId,
  slug,
  viewerId,
}: ResolveMusicPageInput): Promise<MusicPageResolution> => {
  const id = parseMusicId(rawId)
  if (id === undefined) return { kind: 'not-found' }

  let result: Awaited<ReturnType<typeof musicPageService.getMusicPage>>
  try {
    result = await musicPageService.getMusicPage(id, viewerId)
  } catch (error) {
    if (error instanceof InfraError) return { kind: 'degraded' }
    return { kind: 'not-found' }
  }

  const { value: page, isStale } = result
  if (slug !== page.slug) return { kind: 'redirect', location: page.href }
  return { kind: 'ok', page, isStale }
}
