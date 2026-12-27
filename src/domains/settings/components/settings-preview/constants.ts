/**
 * Artwork and sample text of the previews.
 *
 * @module domains/settings/components/settings-preview/constants
 */

import { withMediaRevision } from '@utils/media-revision'

/** Backgrounds without a printed logo. */
export const PREVIEW_ART = {
  closeUp: withMediaRevision(
    '/media/anime/16498/background/default/1?source=thetvdb&w=1280'
  ),
  landscape: withMediaRevision(
    '/media/anime/33352/background/default/4?source=thetvdb&w=1280'
  ),
  song: withMediaRevision(
    '/media/anime/52991/poster/large?source=myanimelist&w=320'
  ),
  nextSong: withMediaRevision(
    '/media/anime/33352/poster/large?source=myanimelist&w=320'
  ),
  page: withMediaRevision('/media/manga/2/cover/large'),
  nextPage: withMediaRevision('/media/manga/656/cover/large'),
} as const

export const SUBTITLE_SAMPLE = [
  'Every letter carries something',
  'we could not say out loud.',
] as const

export const LYRICS_SAMPLE = {
  before: 'まるで御伽の話',
  original: '終わり迎えた証',
  romaji: 'owari mukaeta akashi',
  es: 'la prueba de que llegó su final',
  en: 'proof that it came to an end',
  after: '長すぎる旅路から',
} as const
