/**
 * Image hero of the quick-search preview panel.
 *
 * @module domains/search/components/quick-search/preview/hero
 * @remarks
 * The cover (or portrait) sits on a blurred copy of itself; status, score
 * and counts are overlaid in the corners. Studios and magazines have no
 * usable image, so they get a typographic plate ({@link makePlateHero}).
 */
import { localizeTag } from '@search/utils/localize-row'
import { qsWords } from '@search/components/quick-search/text'
import { make, makePicture } from '@search/components/quick-search/dom'
import { getPersonName } from '@search/utils/person-row'
import {
  QUICK_SEARCH_PREVIEW_HERO,
  QUICK_SEARCH_PREVIEW_HERO_IMAGES,
} from './constants'
import {
  getOwnPreview,
  type QuickSearchPreview,
} from '@search/utils/preview-facts'
import { getHeroNotes, makeMusicPlay, makeScore } from './hero-overlays'
import { makePlateHero } from './hero-plate'
import { makeImage } from './parts'
import {
  makeStatusChip,
  makeTag,
} from '@search/components/quick-search/render/parts'
import type { QuickSearchRow } from '@search/utils/search-rows'

const corner = (position: 'tl' | 'tr' | 'br', ...children: Node[]) => {
  const classes = {
    tl: 'absolute top-2.75 left-2.75',
    tr: 'absolute top-2.75 right-2.75',
    br: 'absolute right-2.75 bottom-2.75 flex flex-col items-end gap-0.5',
  }
  const box = make('span', classes[position])
  box.append(...children)
  return box
}

const getHeroShape = (row: QuickSearchRow) => {
  if (row.type === 'music') return 'cover'
  if (row.thumb === 'round') return 'disc'
  if (row.thumb === 'book') return 'book'
  return 'poster'
}

/** Hero of the row, upgraded to the large image once the extras load. */
export const makeHero = (row: QuickSearchRow, preview?: QuickSearchPreview) => {
  if (row.type === 'studios' || row.type === 'magazines')
    return makePlateHero(row, preview)
  const large = preview && 'imageUrl' in preview ? preview.imageUrl : null
  const small = row.imageUrl ?? large
  const hero = make('div', QUICK_SEARCH_PREVIEW_HERO)
  const person = getPersonName(row)
  if (person) {
    hero.append(
      makePicture(
        large ?? small ?? '',
        `${QUICK_SEARCH_PREVIEW_HERO_IMAGES.disc} overflow-hidden`,
        undefined,
        false,
        false,
        person
      )
    )
    return decorate(hero, row, preview)
  }
  if (!small) return decorate(hero, row, preview)
  const shape = getHeroShape(row)
  hero.append(
    makeImage(
      small,
      'absolute inset-0 size-full scale-125 object-cover blur-[14px] brightness-[.38] saturate-[1.3]'
    ),
    makeImage(small, QUICK_SEARCH_PREVIEW_HERO_IMAGES[shape])
  )
  // The small image already on screen stays under the large one while it loads,
  // so the overlay has no background of its own.
  if (large && large !== small)
    hero.append(
      makeImage(
        large,
        QUICK_SEARCH_PREVIEW_HERO_IMAGES[shape].replace(
          'bg-surface-overlay ',
          ''
        ),
        undefined,
        false
      )
    )
  return decorate(hero, row, preview)
}

const decorate = (
  hero: HTMLElement,
  row: QuickSearchRow,
  preview?: QuickSearchPreview
) => {
  const chip = makeStatusChip(row.status)
  const sequence = getOwnPreview('music', preview)?.sequence
  if (chip) hero.append(corner('tr', chip))
  if (row.badge)
    hero.append(
      corner(
        'tr',
        make(
          'span',
          'font-label bg-editorial-accent rounded-editorial block px-1.5 py-0.5 text-11 font-bold tracking-[0.2em] text-on-brand',
          sequence ? `${row.badge} ${sequence}` : row.badge
        )
      )
    )
  const tag = row.tag ?? (row.type === 'artists' ? 'ARTIST' : undefined)
  if (tag) hero.append(corner('tl', makeTag(localizeTag(qsWords(), tag))))
  if (row.type === 'music') hero.append(...makeMusicPlay(row))
  const notes = getHeroNotes(row, preview)
  if (row.score || notes.length)
    hero.append(
      corner(
        'br',
        ...(row.score ? [makeScore(qsWords().number(row.score))] : []),
        ...notes
      )
    )
  return hero
}
