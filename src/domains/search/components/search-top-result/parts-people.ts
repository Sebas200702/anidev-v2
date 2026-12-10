/**
 * Top result parts of the people catalogs.
 *
 * @module domains/search/components/search-top-result/parts-people
 */
import { type PartsOf, works, searchHref, count } from './parts-helpers'

/** Top result parts of characters, artists, staff. */
export const PARTS_PEOPLE: Pick<PartsOf, 'characters' | 'artists' | 'staff'> = {
  characters: (_row, preview, card) => {
    const voice =
      preview?.voiceCast.find(({ language }) => language === 'Japanese') ??
      preview?.voiceCast[0]
    return {
      metric: count(Number(card.animeCount ?? 0), 'Anime'),
      context: preview?.appearances.length
        ? { label: 'Appears in', items: works(preview.appearances, '/anime') }
        : undefined,
      actions: voice
        ? [{ label: 'Voice actor', href: searchHref('staff', voice.name) }]
        : [],
    }
  },
  artists: (row, preview) => ({
    backdropUrl: preview?.topSongs[0]?.coverUrl,
    metric: preview
      ? count(preview.opCount + preview.edCount, 'Songs')
      : undefined,
    context: preview?.topSongs.length
      ? {
          label: 'Top songs',
          items: preview.topSongs.map(({ title, coverUrl, animeTitle }) => ({
            title: animeTitle ? `${title} · ${animeTitle}` : title,
            imageUrl: coverUrl,
          })),
        }
      : undefined,
    actions: [{ label: 'All songs', href: searchHref('music', row.title) }],
  }),
  staff: (_row, preview) => ({
    metric: preview
      ? count(
          preview.voiceRoles || preview.credits,
          preview.voiceRoles ? 'Voice roles' : 'Credits'
        )
      : undefined,
    context: preview?.knownFor.length
      ? {
          label: 'Known for',
          items: preview.knownFor.map(
            ({ character, imageUrl, animeTitle }) => ({
              title: animeTitle ? `${character} · ${animeTitle}` : character,
              imageUrl,
              isRound: true,
            })
          ),
        }
      : undefined,
  }),
}
