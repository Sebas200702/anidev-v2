/**
 * Showcase entry for the shared status chip.
 *
 * @module shared/components/showcase/entries-status
 */
import StatusChip from '../status-chip/status-chip.astro'
import { STATUS_CHIP_RAW_STATUSES } from './constants'
import type { ShowcaseEntry } from './types'

/** The anime/manga status chip, driven by raw database values. */
export const statusShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'status-chip',
    title: 'StatusChip',
    owner: 'shared',
    summary:
      'Normalised anime/manga status: dot, hollow ring (hiatus) or cross (discontinued) plus a label.',
    component: StatusChip,
    fixture: { status: 'Currently Airing' },
    controls: [
      {
        name: 'status',
        label: 'Raw status',
        kind: 'select',
        options: STATUS_CHIP_RAW_STATUSES,
      },
    ],
    presets: [
      { label: 'airing', values: { status: 'Currently Airing' } },
      { label: 'finished', values: { status: 'Finished Airing' } },
      { label: 'not yet aired', values: { status: 'Not yet aired' } },
      { label: 'publishing', values: { status: 'RELEASING' } },
      { label: 'on hiatus', values: { status: 'on_hiatus' } },
      { label: 'discontinued', values: { status: 'CANCELLED' } },
      { label: 'unknown (renders nothing)', values: { status: 'Unknown' } },
    ],
    stageClass: 'flex justify-center',
  },
]
