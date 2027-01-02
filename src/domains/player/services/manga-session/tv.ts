/**
 * Publishes the chapter on screen for a TV the page may be casting to.
 *
 * @module domains/player/services/manga-session/tv
 */
import { publishMangaTv, type MangaTvFacts } from '@player/cast/manga-tv'
import { clientText } from '@shared/i18n/translate/client'
import type { SessionStore } from './store'
import type { MangaSessionControls } from './session-types'
import { tvPages } from './tv-pages'
import type { MangaSessionState } from './types'

export const toTvFacts = (state: MangaSessionState): MangaTvFacts => {
  const { status, position, next } = state
  const isOpen = status === 'ready' || status === 'ended'
  return {
    number: state.chapterNumber ?? undefined,
    volume:
      state.chapters.find(({ number }) => number === state.chapterNumber)
        ?.volume ?? undefined,
    language: state.language?.toUpperCase() || undefined,
    isRtl: state.reading.direction === 'rtl',
    page: isOpen ? position + 1 : 0,
    total: isOpen ? state.total : 0,
    ...(isOpen ? tvPages(state) : {}),
    animation: state.animation,
    step: state.lastStep,
    nextNumber: next?.number ?? undefined,
    note: state.languageNotice ?? undefined,
    problem:
      status === 'error'
        ? clientText('No source has this chapter right now.')
        : undefined,
    languages: state.languages.slice(0, 12).map((code) => code.toUpperCase()),
  }
}

/** Publishes on every change until the returned cleanup runs. */
export const publishToTv = (
  store: SessionStore,
  controls: MangaSessionControls
) => {
  const turn = {
    next: controls.next,
    previous: controls.previous,
    chapter: controls.openNext,
  }
  let last = ''
  let withdraw = () => {}
  const publish = () => {
    const facts = toTvFacts(store.getState())
    const key = JSON.stringify(facts)
    if (key === last) return
    last = key
    withdraw = publishMangaTv(facts, (to) => turn[to]())
  }
  const stop = store.subscribe(publish)
  publish()
  return () => {
    stop()
    withdraw()
  }
}
