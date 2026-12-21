/**
 * Showcase entries of the queue drawer and the mobile bottom bar.
 *
 * @module domains/player/showcase/surface-entries
 */
import MobileBarShowcase from '@player/components/MobileBar/mobile-bar-showcase.astro'
import QueueDrawerShowcase from '@player/components/QueueDrawer/queue-drawer-showcase.astro'
import QueueAddPickerShowcase from '@player/components/QueueAddPicker/queue-add-picker-showcase.astro'
import type { ShowcaseEntry } from '@components/showcase'
import { musicItemFixture, queueRowsFixture } from '@player/fixtures'
import {
  textControl,
  numberControl,
  selectControl,
  booleanControl,
  statusControl,
} from './controls'

/** Narrow-layout surfaces of the player. */
export const surfaceShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'queue-add-picker',
    title: 'QueueAddPicker',
    owner: 'player',
    summary:
      'Asks which episodes or chapters of an anime or manga to queue: all, unwatched (locked until there is a watch history) or a checklist with shift-click ranges. A modal dialog from md up, a bottom sheet below; the toast confirms each add.',
    component: QueueAddPickerShowcase,
    fixture: {
      title: 'Sousou no Frieren',
      view: 'root',
      status: 'ready',
      count: 28,
      total: 28,
      chosen: 3,
      toast: 'Added 28 episodes to queue',
    },
    controls: [
      textControl('title', 'Title'),
      selectControl('view', 'View', ['root', 'choose']),
      selectControl('status', 'Status', ['loading', 'ready', 'error']),
      numberControl('count', 'Episodes listed'),
      numberControl('total', 'Episodes in series'),
      numberControl('chosen', 'Chosen'),
      textControl('toast', 'Toast'),
    ],
    presets: [
      { label: 'checklist', values: { view: 'choose' } },
      { label: 'long series', values: { count: '500', total: '1100' } },
      { label: 'loading', values: { status: 'loading', count: '0' } },
    ],
    stageClass: 'max-w-md',
  },
  {
    slug: 'queue-drawer',
    title: 'QueueDrawer',
    owner: 'player',
    summary:
      'Frame of the queue on pages without a dock: a non-modal 400 px panel from md up, a bottom sheet below. It wraps the same queue list as the side column.',
    component: QueueDrawerShowcase,
    fixture: queueRowsFixture,
    controls: [textControl('summary', 'Summary')],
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
      lyricLine: 'Sample active line',
      artworkUrl: musicItemFixture.artworkUrl,
      thumb: 'square',
      status: 'playing',
      progress: 0.4,
    },
    controls: [
      textControl('title', 'Title'),
      textControl('subtitle', 'Artist'),
      textControl('lyricLine', 'Lyric line'),
      statusControl,
      booleanControl('isBusy', 'Buffering'),
      selectControl('thumb', 'Thumbnail', ['video', 'square', 'portrait']),
      numberControl('progress', 'Progress (0-1)'),
    ],
    stageClass: 'max-w-sm',
  },
]
