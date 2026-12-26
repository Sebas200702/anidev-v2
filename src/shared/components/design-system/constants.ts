/**
 * The sections of the design-system page, in order.
 *
 * @module shared/components/design-system/constants
 */
import type { PixelEmblemName } from '@components/pixel-emblem'

export interface DsSectionInfo {
  id: string
  label: string
  kanji: string
  emblem: PixelEmblemName
  guide: string
}

export const DS_SECTIONS = [
  {
    id: 'color',
    label: 'Color',
    kanji: '色',
    emblem: 'star',
    guide:
      'Brand follows the accent you pick; neutrals and feedback colors stay put.',
  },
  {
    id: 'type',
    label: 'Type',
    kanji: '文字',
    emblem: 'book',
    guide: 'Two families, each with one job. Sizes are the real classes.',
  },
  {
    id: 'header',
    label: 'Section header',
    kanji: '見出し',
    emblem: 'bookmark',
    guide:
      'One header for every section of the catalog. Legal text and settings groups stay plain.',
  },
  {
    id: 'buttons',
    label: 'Buttons',
    kanji: '操作',
    emblem: 'gear',
    guide:
      'Eight classes, no other button styles. Loading dims the button and sets aria-busy.',
  },
  {
    id: 'cards',
    label: 'Cards',
    kanji: '作品',
    emblem: 'tv',
    guide: 'Pick by what the thing is, then by how much room it has.',
  },
  {
    id: 'controls',
    label: 'Form controls',
    kanji: '入力',
    emblem: 'list',
    guide: 'Settings apply as you touch them, so there is no save button.',
  },
  {
    id: 'pixel',
    label: 'Pixel art',
    kanji: 'ドット絵',
    emblem: 'image',
    guide: 'Emblems name sections, scenes give a page its face.',
  },
  {
    id: 'shape',
    label: 'Surfaces and shape',
    kanji: '形',
    emblem: 'building',
    guide: 'Square corners, one hard shadow, no soft cards.',
  },
  {
    id: 'rules',
    label: 'Do and don’t',
    kanji: '指針',
    emblem: 'shield',
    guide: 'Calls already made on real screens.',
  },
] as const satisfies readonly DsSectionInfo[]

export type DsSectionId = (typeof DS_SECTIONS)[number]['id']

/** Artwork of the demos, by the catalog ids the board draws. */
export const DS_POSTERS = [52991, 5114, 9253, 16498].map(
  (id) => `/media/anime/${id}/poster/large`
)

/** A character portrait for the portrait and avatar demos. */
export const DS_PORTRAIT = '/media/character/11/image'
