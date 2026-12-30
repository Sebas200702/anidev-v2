/**
 * One title of each kind a room can play, ready to print on the ticket.
 *
 * @module domains/party/components/party-ticket/picks
 */
import { getMusicRoute } from '@player/utils/music-item'
import { buildCatalogHref } from '@utils/entity-route/catalog-href'
import type { TicketPick, TicketSources } from './types'
import type { Say } from '@party/utils/say'

/** The line under a title: an artist is a name, the rest is our text. */
export const describeDetail = (
  { kind, detail }: TicketPick,
  say: Say
): string => {
  if (kind === 'song') return detail
  const text = kind === 'episode' ? 'Episode {number}' : 'Chapter {number}'
  return say(text, { number: detail.split(' ').at(-1) ?? '' })
}

/** @returns Only the kinds that have a title */
export const toTicketPicks = ({
  anime,
  song,
  chapter,
}: TicketSources): TicketPick[] => {
  const picks: TicketPick[] = []
  if (anime) {
    picks.push({
      kind: 'episode',
      label: 'Episode',
      title: anime.title,
      detail: 'Episode 1',
      imageUrl: anime.imageUrl,
      href: buildCatalogHref('anime', anime.malId, anime.title),
      path: `/anime/${anime.malId}/episode/1`,
    })
  }
  if (song) {
    picks.push({
      kind: 'song',
      label: 'Song',
      title: song.title,
      detail: song.artists.map(({ name }) => name).join(', '),
      imageUrl: song.coverUrl,
      href: getMusicRoute(song.id, song.title),
      path: `/music/${song.id}`,
    })
  }
  if (chapter) {
    picks.push({
      kind: 'chapter',
      label: 'Chapter',
      title: chapter.title,
      detail: `Chapter ${chapter.chapterNumber}`,
      imageUrl: chapter.imageUrl,
      href: buildCatalogHref('manga', chapter.malId, chapter.title),
      path: `/manga/${chapter.malId}/chapter/${chapter.chapterId}`,
    })
  }
  return picks
}
