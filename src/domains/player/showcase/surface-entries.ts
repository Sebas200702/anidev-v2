/**
 * Showcase entries of the queue drawer and the mobile bottom bar.
 *
 * @module domains/player/showcase/surface-entries
 */
import MobileBarShowcase from '@player/components/MobileBar/MobileBarShowcase.astro'
import QueueDrawerShowcase from '@player/components/QueueDrawer/QueueDrawerShowcase.astro'
import type { ShowcaseEntry } from '@components/showcase'
import { musicItemFixture, queueRowsFixture } from '../fixtures'

const statusControl = {
  name: 'status',
  label: 'Status',
  kind: 'select',
  options: ['playing', 'paused', 'loading', 'error'],
} as const

/** Narrow-layout surfaces of the player. */
export const surfaceShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'queue-drawer',
    title: 'QueueDrawer',
    owner: 'player',
    summary:
      'Frame of the queue on pages without a dock: a non-modal 400 px panel from md up, a bottom sheet below. It wraps the same queue list as the side column.',
    component: QueueDrawerShowcase,
    fixture: queueRowsFixture,
    controls: [{ name: 'summary', label: 'Summary', kind: 'text' }],
    stageClass: 'max-w-md',
  },
  {
    slug: 'mobile-bar',
    title: 'MobileBar',
    owner: 'player',
    summary:
      'Bottom bar of the player below md: thumbnail by kind, title, 44 px buttons and a progress line. Swipe down closes it, swipe up opens the item page.',
    component: MobileBarShowcase,
    fixture: {
      title: musicItemFixture.title,
      subtitle: musicItemFixture.subtitle,
      lyricLine: 'Línea activa de ejemplo',
      artworkUrl: musicItemFixture.artworkUrl,
      thumb: 'square',
      status: 'playing',
      progress: 0.4,
    },
    controls: [
      { name: 'title', label: 'Title', kind: 'text' },
      { name: 'subtitle', label: 'Artist', kind: 'text' },
      { name: 'lyricLine', label: 'Lyric line', kind: 'text' },
      statusControl,
      {
        name: 'thumb',
        label: 'Thumbnail',
        kind: 'select',
        options: ['video', 'square', 'portrait'],
      },
      { name: 'progress', label: 'Progress (0-1)', kind: 'number' },
    ],
    stageClass: 'max-w-sm',
  },
]
