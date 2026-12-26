/**
 * Points the hero read button at the newest saved position.
 *
 * @module domains/manga/components/manga-read-button/resume
 * @remarks Runs after the device sync: it also knows the account's position
 * (written to this device so the reader opens on the same page) and draws the
 * share of the chapter already read.
 */
import { showContinueBar } from '@components/continue-bar/show'
import { buildChapterHref } from '@manga/utils/manga-chapter-href'
import { seedLocalManga } from '@search/components/continue-shelf/local'
import { loadMangaResume } from '@search/components/hero-continue'
import { findRoot, LINK } from './controller'

/** Applies the newest position to the button, if there is one. */
export const resumeReadButton = async (): Promise<void> => {
  const root = findRoot()
  const link = root?.querySelector<HTMLAnchorElement>(LINK)
  const malId = Number(root?.dataset.malId)
  if (!link || !malId) return
  const resume = await loadMangaResume(malId)
  if (!resume || !link.isConnected) return
  if (resume.account) seedLocalManga(resume.account)
  link.href = buildChapterHref(malId, resume.chapterId)
  link.dataset.state = 'ready'
  link.dataset.chapterId = resume.chapterId
  link.dataset.chapterNumber = String(resume.chapterNumber)
  const label = link.querySelector('[data-manga-read-label]')
  if (label) label.textContent = `Continue ch. ${resume.chapterNumber}`
  showContinueBar(link, resume.share)
}
