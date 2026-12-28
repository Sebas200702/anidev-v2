/**
 * Query of a picture request and the answers that carry no bytes.
 *
 * @module domains/media/utils/media-route/answers
 */
import { PLACEHOLDER_CACHE_CONTROL } from '@media/constants'
import type { ImageSource } from '@media/utils/image/optimize-util'

export interface OptimizedQuery {
  w?: number
  q?: number
  source?: ImageSource
  on?: 'light'
  r?: string
  v?: string
  e?: string
  fallback?: 'none'
}

/** The answers without bytes: a gone tag, or no picture for `fallback=none`. */
export const refuse = (
  url: string,
  { fallback }: OptimizedQuery,
  image: { isGone?: boolean; isPlaceholder?: boolean }
): Response | undefined => {
  if (image.isGone) return redirectUntagged(url)
  if (fallback !== 'none' || !image.isPlaceholder) return undefined
  return notFound()
}

export const notFound = (): Response =>
  new Response(null, {
    status: 404,
    headers: { 'Cache-Control': PLACEHOLDER_CACHE_CONTROL },
  })

export const isMatch = (header: string | null, etag: string): boolean =>
  (header ?? '')
    .split(',')
    .some((tag) => tag.trim().replace(/^W\//, '') === etag)

/** Sends a tag no stored picture has to the same URL without it. */
export const redirectUntagged = (url: string): Response => {
  const { pathname, searchParams } = new URL(url)
  searchParams.delete('v')
  const query = searchParams.toString()
  return new Response(null, {
    status: 302,
    headers: {
      Location: query ? `${pathname}?${query}` : pathname,
      'Cache-Control': PLACEHOLDER_CACHE_CONTROL,
    },
  })
}
