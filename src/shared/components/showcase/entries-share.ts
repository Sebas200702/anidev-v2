/**
 * Showcase entries for the shared share button.
 *
 * @module shared/components/showcase/entries-share
 */
import ShareButton from '@components/share-button/share-button.astro'
import type { ShowcaseEntry } from './types'

/** The icon-only Web Share button. */
export const shareShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'share-button',
    title: 'ShareButton',
    owner: 'shared',
    summary:
      'Icon-only share: native share sheet, else copies the link and says so.',
    component: ShareButton,
    fixture: {
      url: 'https://anidev.app/anime/52991/sousou-no-frieren',
      title: 'Sousou no Frieren',
      text: 'Watch Sousou no Frieren on AniDev',
    },
    controls: [
      { name: 'url', label: 'URL', kind: 'text' },
      { name: 'title', label: 'Title', kind: 'text' },
      { name: 'text', label: 'Text', kind: 'text' },
    ],
    presets: [
      { label: 'with text', values: { text: 'Watch it on AniDev' } },
      { label: 'title only', values: { text: '' } },
    ],
  },
]
