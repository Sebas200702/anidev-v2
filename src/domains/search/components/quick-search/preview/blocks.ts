/**
 * Per-catalog context block of the quick-search preview panel.
 *
 * @module domains/search/components/quick-search/preview/blocks
 * @remarks
 * One block fills the height under the facts: synopsis and genres, the
 * adaptation, songs, appearances, roles or notable works. Each empty part is
 * skipped, so whatever is left moves up.
 */
import { make } from '@search/components/quick-search/dom'
import { buildCatalogHref } from '@utils/entity-route'
import { flipName } from '@search/utils/preview-facts'
import {
  makeChevron,
  makeChips,
  makeClamp,
  makeImage,
  makeLink,
  makeSection,
  makeSkeleton,
  makeStrip,
} from './parts'
import { makeSongList, makeStoreGrid } from './songs'
import type {
  PreviewOf,
  PreviewWork,
  QuickSearchPreview,
} from '@search/utils/preview-facts'
import { makeStatusBar } from './status-bar'
import { buildFullSearchHref } from '@search/utils/search-rows'
import type { QuickSearchType } from '@search/utils/search-rows'

type Block<Type extends QuickSearchType> = (
  preview: PreviewOf<Type>
) => (Node | false | null | undefined | '')[]

const animeHref = ({ malId, title }: PreviewWork) =>
  buildCatalogHref('anime', malId, title)
const mangaHref = ({ title }: PreviewWork) =>
  buildFullSearchHref(title, 'manga')
const toItems = (works: PreviewWork[], href: (work: PreviewWork) => string) =>
  works.map((work) => ({ ...work, href: href(work), label: work.title }))

const makeAdaptation = (work: PreviewWork) => {
  const link = makeLink(
    animeHref(work),
    'text-on-surface hover:text-editorial-ink flex h-14 min-w-0 shrink-0 items-center gap-2.5 transition-colors'
  )
  const text = make('span', 'flex min-w-0 flex-1 flex-col gap-0.5')
  text.append(
    make('span', 'truncate text-sm font-bold', work.title),
    make(
      'span',
      'font-label text-on-surface-muted text-[11px] tracking-[0.08em] uppercase',
      'Anime adaptation'
    )
  )
  link.append(
    makeImage(
      work.imageUrl,
      'border-border-strong bg-surface-overlay rounded-editorial h-13 w-9 shrink-0 border object-cover',
      72
    ),
    text,
    makeChevron()
  )
  return link
}

const blocksByType: { [Type in QuickSearchType]: Block<Type> } = {
  anime: ({ synopsis, genres }) => [
    synopsis && makeClamp(synopsis),
    genres.length > 0 && makeChips(genres),
  ],
  manga: ({ adaptation, synopsis, genres }) => [
    adaptation && makeSection('Adapted as'),
    adaptation && makeAdaptation(adaptation),
    !adaptation && synopsis && makeClamp(synopsis),
    genres.length > 0 && makeChips(genres),
  ],
  music: ({ streams, artist, moreByArtist }) => [
    streams.length > 0 && makeSection('Listen on'),
    streams.length > 0 && makeStoreGrid(streams),
    artist && moreByArtist.length > 0 && makeSection(`More by ${artist.name}`),
    moreByArtist.length > 0 && makeSongList(moreByArtist),
  ],
  characters: ({ appearances }) => [
    appearances.length > 0 && makeSection('Appears in'),
    makeStrip(toItems(appearances, animeHref), 'poster'),
  ],
  artists: ({ topSongs }) => [
    topSongs.length > 0 && makeSection('Top songs'),
    makeSongList(topSongs),
  ],
  staff: ({ knownFor }) => [
    knownFor.length > 0 && makeSection('Known for'),
    makeStrip(
      knownFor.map(({ character, imageUrl, animeTitle }) => ({
        href: buildFullSearchHref(character, 'characters'),
        imageUrl,
        label: flipName(character),
        caption: animeTitle,
      })),
      'round'
    ),
  ],
  studios: ({ about, notableWorks }) => [
    about && makeClamp(about),
    notableWorks.length > 0 && makeSection('Notable works'),
    makeStrip(toItems(notableWorks, animeHref), 'poster'),
  ],
  magazines: (preview) => [
    preview.works > 0 && makeStatusBar(preview),
    preview.topManga.length > 0 && makeSection('Top serialized'),
    makeStrip(toItems(preview.topManga, mangaHref), 'book'),
  ],
}

/** Context block: skeleton while loading, nothing when the extras failed. */
export const makeBlock = (
  type: QuickSearchType,
  extra: QuickSearchPreview | 'loading' | undefined
): Node[] => {
  if (extra === 'loading') return [makeSkeleton()]
  if (extra?.type !== type) return []
  return (blocksByType[type] as Block<typeof type>)(extra as never).filter(
    (node): node is Node => node instanceof Node
  )
}
