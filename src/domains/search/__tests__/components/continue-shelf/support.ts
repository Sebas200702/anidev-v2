/**
 * Fixtures of the continue section tests.
 *
 * @module domains/search/__tests__/components/continue-shelf/support
 */
import type {
  ContinueAnimeItem,
  ContinueMangaItem,
} from '@search/components/continue-shelf/types'

export const anime = (
  id: number,
  over: Partial<ContinueAnimeItem> = {}
): ContinueAnimeItem => ({
  kind: 'anime',
  animeId: id,
  title: `Anime ${id}`,
  posterUrl: `/poster/${id}`,
  episodeId: 100 + id,
  episodeNumber: 4,
  episodeTitle: null,
  thumbnailUrl: `/thumb/${id}`,
  progressSeconds: 600,
  durationSeconds: 1440,
  href: `/anime/${id}/episode/4`,
  updatedAt: '2026-12-01T10:00:00.000Z',
  ...over,
})

export const manga = (
  id: number,
  over: Partial<ContinueMangaItem> = {}
): ContinueMangaItem => ({
  kind: 'manga',
  mangaId: id,
  title: `Manga ${id}`,
  coverUrl: `/cover/${id}`,
  source: 'api',
  chapterId: '42',
  chapterNumber: 12,
  page: 6,
  pageCount: 20,
  pageImageUrl: `/api/manga/${id}/page-thumb?page=6`,
  href: `/manga/${id}/chapter/42`,
  updatedAt: '2026-12-01T10:00:00.000Z',
  ...over,
})

const card = (
  kind: string,
  template = kind
) => `<template data-continue-template="${template}">
  <article data-continue-card="${kind}">
    <button data-continue-dismiss></button>
    <a data-continue-link href="/"><img data-continue-image hidden alt="" />
      <div role="progressbar" data-progress-bar aria-valuenow="0"><span data-progress-fill></span></div>
      <h3 data-continue-title></h3><p data-continue-meta></p><span data-continue-duration hidden></span></a>
  </article></template>`

/** What the home ships: hidden root, empty rails and the two templates. */
export const SECTION_HTML = `<div data-home-section="continue" hidden>
  ${['all', 'anime', 'manga']
    .map(
      (id) =>
        `<div data-continue-rail="${id}" hidden><ul data-rail-track></ul></div>`
    )
    .join('')}
  ${card('anime')}${card('manga')}${card('manga', 'manga-row')}
</div>`
