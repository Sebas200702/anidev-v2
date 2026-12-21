/**
 * Showcase entries for the shared add-to-queue button.
 *
 * @module shared/components/showcase/entries-queue
 */
import AddToMenu from '@components/add-to-menu/add-to-menu.astro'
import QueueAddButton from '@components/queue-add-button/queue-add-button.astro'
import type { ShowcaseEntry } from './types'

/** "Add to queue" in its looks, and the "Add to" menu that holds it. */
export const queueShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'queue-add-button',
    title: 'QueueAddButton',
    owner: 'shared',
    summary:
      'Add to queue for a song, anime, manga, episode or chapter. Songs, episodes and chapters are added at once; anime and manga open the player picker. Looks: hero (beside Watch / Read now), overlay (poster corner, shown on hover with a mouse) and row (icon).',
    component: QueueAddButton,
    fixture: {
      variant: 'hero',
      request: { kind: 'anime', malId: 52991, title: 'Sousou no Frieren' },
    },
    controls: [
      {
        name: 'variant',
        label: 'Variant',
        kind: 'select',
        options: ['hero', 'overlay', 'row'],
      },
      { name: 'request', label: 'Request', kind: 'json' },
    ],
    presets: [
      { label: 'anime hero', values: { variant: 'hero' } },
      {
        label: 'song row',
        values: {
          variant: 'row',
          request: JSON.stringify({
            kind: 'music',
            audioUrl: '/media/music/1/audio',
            title: 'Idol',
            artist: 'YOASOBI',
          }),
        },
      },
      {
        label: 'episode overlay',
        values: {
          variant: 'overlay',
          request: JSON.stringify({
            kind: 'episode',
            malId: 52991,
            number: 7,
            animeTitle: 'Sousou no Frieren',
          }),
        },
      },
    ],
  },
  {
    slug: 'add-to-menu',
    title: 'AddToMenu',
    owner: 'shared',
    summary:
      '"Add to" button of the anime hero: a native details menu with Queue (opens the episode picker) and the List control the page slots in. Closes on an outside press, Escape or the queue pick.',
    component: AddToMenu,
    fixture: {
      queue: { kind: 'anime', malId: 52991, title: 'Sousou no Frieren' },
    },
    controls: [{ name: 'queue', label: 'Queue request', kind: 'json' }],
    stageClass: 'min-h-64',
  },
]
