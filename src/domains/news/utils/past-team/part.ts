/**
 * What a page that announces a cour or part tells of how its season ran so far,
 * taken out of what the author reads. In doubt a paragraph stays. Pure.
 *
 * @module domains/news/utils/past-team/part
 */
import { seasonsIn } from '@news/utils/news-meaning/seasons'
import { type PartPage, partNews } from '@news/utils/source-claims/part'

/** Emptied, not removed: a paragraph is cited by its place. */
export const withoutOtherParts = <Page extends PartPage>(
  pages: readonly Page[]
): string[][] => {
  const news = partNews(pages)
  if (!news) return pages.map(({ paragraphs }) => [...paragraphs])
  const { season } = news.part
  return pages.map(({ paragraphs }, page) => {
    let isOpen = false
    return paragraphs.map((text, at) => {
      const told = news.told[page][at]
      const seasons = seasonsIn(text).map((one) => one.season)
      // The history of other seasons is background nobody mistakes.
      const isOfSeason =
        seasons.length > 0
          ? seasons.every((one) => one === season)
          : isOpen || /\bseason's\b/i.test(text)
      const isGone =
        isOfSeason && told.length > 0 && told.every(({ isOther }) => isOther)
      // A list that it opens goes with it.
      isOpen = isGone
      return isGone ? '' : text
    })
  })
}
