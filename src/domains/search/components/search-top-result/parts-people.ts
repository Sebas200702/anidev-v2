/**
 * Top result parts of the people catalogs.
 *
 * @module domains/search/components/search-top-result/parts-people
 */
import { buildCharacterHref } from '@people/utils/people-href'
import {
  mapSongs,
  mapWorks,
  buildSearchHref,
  buildCountMetric,
} from './parts-helpers'
import type { PartsOf } from './types'

const buildStaffMetric = (preview: { voiceRoles: number; credits: number }) => {
  if (preview.voiceRoles) {
    return buildCountMetric(preview.voiceRoles, 'Voice roles')
  }
  return buildCountMetric(preview.credits, 'Credits')
}

/** Top result parts of characters, artists, staff. */
export const PARTS_PEOPLE: Pick<PartsOf, 'characters' | 'artists' | 'staff'> = {
  characters: (_row, preview, card) => {
    const voice =
      preview?.voiceCast.find(({ language }) => language === 'Japanese') ??
      preview?.voiceCast[0]
    return {
      metric: buildCountMetric(Number(card.animeCount ?? 0), 'Anime'),
      context: preview?.appearances.length
        ? {
            label: 'Appears in',
            items: mapWorks(preview.appearances, 'anime'),
          }
        : undefined,
      actions: voice
        ? [{ label: 'Voice actor', href: buildSearchHref('staff', voice.name) }]
        : [],
    }
  },
  artists: (row, preview) => ({
    backdropUrl: preview?.topSongs[0]?.coverUrl,
    metric: preview
      ? buildCountMetric(preview.opCount + preview.edCount, 'Songs')
      : undefined,
    context: preview?.topSongs.length
      ? {
          label: 'Top songs',
          items: mapSongs(preview.topSongs),
        }
      : undefined,
    actions: [
      { label: 'All songs', href: buildSearchHref('music', row.title) },
    ],
  }),
  staff: (_row, preview) => ({
    metric: preview ? buildStaffMetric(preview) : undefined,
    context: preview?.knownFor.length
      ? {
          label: 'Known for',
          items: preview.knownFor.map(
            ({ characterId, character, imageUrl, animeTitle }) => ({
              title: animeTitle ? `${character} · ${animeTitle}` : character,
              imageUrl,
              href: buildCharacterHref({
                malId: characterId,
                name: character,
              }),
              isRound: true,
            })
          ),
        }
      : undefined,
  }),
}
