/**
 * The information card of a studio.
 *
 * @module domains/producer/components/studio-page/info-groups
 * @remarks The hero says the founding date, anime count, score and years.
 */
import { pruneGroups } from '@components/info-card/helpers'
import type { InfoGroup } from '@components/info-card/types'
import { buildLinksGroup } from '@people/components/entity-links'
import type { StudioPage } from '@producer/services/producer-studio'
import {
  buildGenreTags,
  buildStudioInfoRows,
} from '@producer/utils/studio-page'

const ELSEWHERE = new Set([
  'Role',
  'Established',
  'Anime',
  'Avg. score',
  'Active',
])

/** Company facts, top genres and links. */
export const buildStudioInfoGroups = (page: StudioPage): InfoGroup[] =>
  pruneGroups([
    {
      title: 'Details',
      blocks: [
        {
          kind: 'facts',
          facts: buildStudioInfoRows(page)
            .filter(({ label }) => !ELSEWHERE.has(label))
            .map((row) =>
              row.label === 'Also' ? { ...row, label: 'Also known as' } : row
            ),
        },
      ],
    },
    {
      title: 'Genres',
      blocks: [
        { kind: 'words', words: buildGenreTags(page.topGenres, 'anime') },
      ],
    },
    buildLinksGroup(page.links),
  ])
