/**
 * Top result parts of the people catalogs.
 *
 * @module domains/search/components/search-top-result/parts-people
 */
import { PLAIN_WORDS } from '@search/utils/localize-row'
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
  characters: (_row, preview, card, words = PLAIN_WORDS) => {
    const voice =
      preview?.voiceCast.find(({ language }) => language === 'Japanese') ??
      preview?.voiceCast[0]
    return {
      metric: buildCountMetric(Number(card.animeCount ?? 0), 'Anime'),
      context: preview?.appearances.length
        ? {
            label: words.text('Appears in'),
            items: mapWorks(preview.appearances, 'anime'),
          }
        : undefined,
      actions: voice
        ? [
            {
              label: words.text('Voice actor'),
              href: buildSearchHref('staff', voice.name),
            },
          ]
        : [],
    }
  },
  artists: (row, preview, _card, words = PLAIN_WORDS) => ({
    backdropUrl: preview?.topSongs[0]?.coverUrl,
    metric: preview
      ? buildCountMetric(preview.opCount + preview.edCount, 'Songs')
      : undefined,
    context: preview?.topSongs.length
      ? {
          label: words.text('Top songs'),
          items: mapSongs(preview.topSongs),
        }
      : undefined,
    actions: [
      {
        label: words.text('All songs'),
        href: buildSearchHref('music', row.title),
      },
    ],
  }),
  staff: (_row, preview, _card, words = PLAIN_WORDS) => ({
    metric: preview ? buildStaffMetric(preview) : undefined,
    context: preview?.knownFor.length
      ? {
          label: words.text('Known for'),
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
