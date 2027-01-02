/**
 * Draws the chapter on the TV.
 *
 * @module domains/player/components/cast-tv/render-reader
 */
import type { TvChapter } from '@player/cast/protocol'
import type { TvModel } from '@player/cast/tv-screen'
import { show, source, text, width } from './dom'

const chapterName = (number?: number) =>
  number === undefined ? 'this chapter' : `chapter ${number}`

/** The full-screen card in place of a page, if any. */
const cardOf = (chapter: TvChapter, isEndShown: boolean) => {
  const { number, title, volume, problem, nextNumber, nextTitle } = chapter
  const { languages = [] } = chapter
  const about = [
    volume === undefined ? '' : `Volume ${volume}`,
    chapter.language,
  ]
  if (problem)
    return {
      kicker: `Chapter ${number ?? ''}`.trim(),
      title: problem,
      text: 'Pick another language or chapter where you cast from.',
      key: languages.length ? `Available: ${languages.join(' · ')}` : '',
      alt: 'Back · Stop casting',
    }
  if (isEndShown && nextTitle)
    return {
      kicker: `Finished ${chapterName(number)}`,
      title: `Next in queue: ${nextTitle}`,
      text: [title, ...about].filter(Boolean).join(' · '),
      key: 'OK · Play it',
      alt: 'Back · Last page',
    }
  if (isEndShown) {
    const isLatest = nextNumber === undefined
    return {
      kicker: `Finished ${chapterName(number)}`,
      title: isLatest
        ? 'That was the latest chapter'
        : `Next: chapter ${nextNumber}`,
      text: [title, ...about].filter(Boolean).join(' · '),
      key: isLatest
        ? 'OK · Back to chapter'
        : `OK · Read chapter ${nextNumber}`,
      alt: isLatest ? 'Back · Stop casting' : 'Back · Last page',
    }
  }
  if (!chapter.pageUrl)
    return {
      kicker: `Opening ${chapterName(number)}`,
      title,
      text: [...about, chapter.isRtl ? 'Right to left' : 'Left to right']
        .filter(Boolean)
        .join(' · '),
      key: 'From your preferences',
      alt: '',
      isLoading: true,
    }
  return undefined
}

export function renderReader(model: TvModel, now: number) {
  const { chapter, ui } = model
  show('reader', Boolean(chapter))
  if (!chapter) return
  const card = cardOf(chapter, Boolean(model.isEndShown))
  const isTwo = ui.twoPages && Boolean(chapter.spreadUrl)
  const first = chapter.isRtl && isTwo ? chapter.spreadUrl : chapter.pageUrl
  const second = chapter.isRtl ? chapter.pageUrl : chapter.spreadUrl
  source('page', first)
  source('spread', isTwo ? second : undefined)
  show('chapter-card', Boolean(card))
  source('reader-cover', chapter.coverUrl)
  text('card-kicker', card?.kicker ?? '')
  text('card-title', card?.title ?? '')
  text('card-text', card?.text ?? '')
  for (const name of ['card-key', 'card-alt'] as const) {
    const value = (name === 'card-key' ? card?.key : card?.alt) ?? ''
    text(name, value)
    show(name, Boolean(value))
  }
  show('card-loading', Boolean(card?.isLoading))
  const count = chapter.total ? `${chapter.page} / ${chapter.total}` : ''
  const isRaised = !card && now < model.infoUntil
  show('counter', !card && !isRaised && Boolean(count))
  text('counter', count)
  show('reader-head', isRaised)
  show('reader-bar', isRaised)
  text('reader-title', chapter.title)
  const volume = chapter.volume === undefined ? '' : `Volume ${chapter.volume}`
  const name = chapter.number === undefined ? '' : `Chapter ${chapter.number}`
  text(
    'reader-line',
    [name, volume, chapter.language, chapter.note].filter(Boolean).join(' · ')
  )
  width('reader-progress', chapter.total ? chapter.page / chapter.total : 0)
  const way = chapter.isRtl ? 'Right to left' : 'Left to right'
  text('reader-page', `Page ${chapter.page} of ${chapter.total} · ${way}`)
  text('reader-left', chapter.isRtl ? '← Next page' : '← Previous page')
  text('reader-right', chapter.isRtl ? 'Previous page →' : 'Next page →')
}
